"""Cost per successful task: a ledger of every request, joined with the eval's verdicts.

Run:  python cost-per-successful-task.py
      python cost-per-successful-task.py --small 0.10,0.01,0.50 --large 2,0.10,10 --person 0.50

      --small, --large   dollars per million tokens: new input, cached input, output
      --person           dollars it costs when a person has to do a failed task

No key needed, nothing is sent anywhere. Needs only the Python standard library, and
code/_lib/cost_ledger.py from this repository.

What is real and what is not. The tickets, tokens, failures and pass rates come from a SIMULATION
whose assumptions are at the top of cost_ledger.py. No model was run, and "small" and "large" are
not any vendor's models. The default prices are two price points that vendors listed on 2026-12-26.
Prices change: pass today's.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. price one request, cached input included
  2. add up the requests of each task
  3. join with the verdicts: cost per successful task
  4. add what a failure costs
  5. a cheaper prompt that costs more
  6. the join that loses the worst tasks
  7. one shape for two vendors' usage, the break-even, noise, and where the money goes
"""

import argparse
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from cost_ledger import simulate

LARGE = {"model": "large", "pass_pct": 88, "bad_pct": 3}


# ----- 1. one request --------------------------------------------------------------------------

def price_row(row, prices):
    p = prices[row["model"]]
    return (row["fresh"] * p["fresh"] + row["cached"] * p["cached"] + row["output"] * p["output"]) / 1_000_000


# ----- 2. one task -----------------------------------------------------------------------------

def cost_by_task(rows, prices):
    """Every request counts, whatever became of it."""
    costs = {}
    for row in rows:
        costs[row["task"]] = costs.get(row["task"], 0) + price_row(row, prices)
    return costs


# ----- 3. one success --------------------------------------------------------------------------

def cost_per_success(costs, verdicts):
    """All the money, divided by the tasks that passed. A task with no verdict did not pass."""
    passed = sum(verdicts.get(task, False) for task in costs)
    return sum(costs.values()) / passed if passed else None


# ----- 4. the failures too ---------------------------------------------------------------------

def all_in(costs, verdicts, person_cost):
    """Per task, when a person does every task that failed. Then every task ends done."""
    failed = sum(not verdicts.get(task, False) for task in costs)
    return (sum(costs.values()) + failed * person_cost) / len(costs)


# ----- 7. usage in one shape, and the break-even ------------------------------------------------

def one_shape(vendor, usage):
    if vendor == "anthropic":                                  # input_tokens leaves the cached part out
        return {"fresh": usage["input_tokens"], "cached": usage["cache_read_input_tokens"],
                "written": usage["cache_creation_input_tokens"], "output": usage["output_tokens"]}
    details = usage["input_tokens_details"]                    # OpenAI: input_tokens is the whole input
    cached, written = details["cached_tokens"], details["cache_write_tokens"]
    return {"fresh": usage["input_tokens"] - cached - written, "cached": cached,
            "written": written, "output": usage["output_tokens"]}


def points_to_break_even(cheap_per_task, dear_per_task, person_cost):
    """How many more tasks in 100 the dearer route must get right to pay for itself."""
    return 100 * (dear_per_task - cheap_per_task) / person_cost


def k(dollars):
    """Dollars per 1,000 of something."""
    return f"${1000 * dollars:.2f}"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--small", default="0.10,0.01,0.50")
    parser.add_argument("--large", default="2,0.10,10")
    parser.add_argument("--person", type=float, default=0.50)
    args = parser.parse_args()
    prices = {name: dict(zip(("fresh", "cached", "output"), map(float, getattr(args, name).split(",")))) for name in ("small", "large")}
    usual = (args.small, args.large, args.person) == ("0.10,0.01,0.50", "2,0.10,10", 0.50)

    print("1. one request:", price_row({"model": "large", "fresh": 1_000, "cached": 1_500, "output": 300}, prices))

    print("2 to 4. two routes, the same 500 tickets. All amounts are per 1,000")
    seen = {}
    for name, settings in (("small", {}), ("large", LARGE)):
        rows, verdicts = simulate(**settings)
        costs = cost_by_task(rows, prices)
        seen[name] = (rows, verdicts, costs)
        print(f"   {name}: {len(rows)} requests, {sum(verdicts.values())} of {len(costs)} right, {len(costs) - len(verdicts)} with no answer. "
              f"per request {k(sum(costs.values()) / len(rows))}, per task {k(sum(costs.values()) / len(costs))}, "
              f"per success {k(cost_per_success(costs, verdicts))}, all in {k(all_in(costs, verdicts, args.person))}")
    rows, verdicts, costs = seen["small"]
    print("   the first five tickets:", [(r["task"], r["outcome"], f"{1000 * price_row(r, prices):.3f}") for r in rows if r["task"] < 5],
          [verdicts.get(t) for t in range(5)])
    lost = sum(price_row(r, prices) for r in rows if r["outcome"] != "ok")
    print(f"   small: requests that gave nothing usable took {lost / sum(costs.values()):.0%} of the money")

    print("5. half the ticket text, on the large route")
    for label, settings in (("whole ticket", LARGE), ("half of it", {**LARGE, "pass_pct": 82, "ticket_scale": 0.5})):
        r, v = simulate(**settings)
        c = cost_by_task(r, prices)
        print(f"   {label:12} per request {k(sum(c.values()) / len(r))}  right {sum(v.values())}  per success {k(cost_per_success(c, v))}  all in {k(all_in(c, v, args.person))}")

    print("6. a day when half the replies have a broken format")
    r, v = simulate(bad_pct=50)
    c = cost_by_task(r, prices)
    joined = {t: c[t] for t in v}
    print(f"   {len(v)} of {len(c)} tasks have a verdict. joined: pass rate {sum(v.values()) / len(v):.1%}, per success {k(cost_per_success(joined, v))}")
    print(f"   every task:                         pass rate {sum(v.values()) / len(c):.1%}, per success {k(cost_per_success(c, v))}")

    print("7. deeper")
    a = one_shape("anthropic", {"input_tokens": 1_000, "cache_read_input_tokens": 4_000, "cache_creation_input_tokens": 7_000, "output_tokens": 300})
    o = one_shape("openai", {"input_tokens": 12_000, "input_tokens_details": {"cached_tokens": 4_000, "cache_write_tokens": 7_000}, "output_tokens": 300})
    print("   one shape:", a, a == o)
    assert a == o
    per = {name: sum(s[2].values()) / 500 for name, s in seen.items()}
    print(f"   break-even: {points_to_break_even(per['small'], per['large'], args.person):.2f} points at ${args.person}; "
          f"{points_to_break_even(per['small'], per['large'], 0.02):.0f} points at $0.02")
    pick = random.Random(1)
    for n in (50, 500):
        got = []
        for _ in range(1000):
            sample = [pick.randrange(500) for _ in range(n)]
            passed = sum(verdicts.get(t, False) for t in sample)
            got.append(sum(costs[t] for t in sample) / passed)
        got.sort()
        print(f"   {n} tasks: cost per success, middle 95 in 100 of redraws: {k(got[25])} to {k(got[974])}")
    top = sorted(costs.values(), reverse=True)
    print(f"   the dearest 50 of 500 tasks took {sum(top[:50]) / sum(top):.0%} of the money, the cheapest 250 took {sum(top[250:]) / sum(top):.0%}")
    if usual:
        assert sum(seen["small"][1].values()) == 304 and sum(seen["large"][1].values()) == 445
        _, large_verdicts, large_costs = seen["large"]
        assert cost_per_success(costs, verdicts) < cost_per_success(large_costs, large_verdicts)
        assert all_in(costs, verdicts, 0.5) > all_in(large_costs, large_verdicts, 0.5)


if __name__ == "__main__":
    main()
