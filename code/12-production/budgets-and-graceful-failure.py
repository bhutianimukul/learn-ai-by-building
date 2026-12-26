"""Budgets and graceful failure: hold money before a call, step down before you stop, and say what happened.

Run:  python budgets-and-graceful-failure.py        no key needed, nothing is sent anywhere

Needs only the Python standard library, and code/_lib/budgets.py from this repository.

The day is a SIMULATION. No model runs: a stand-in returns only how many tokens a reply used. The two prices
are from vendors' lists on 2026-12-26. The assumptions are at the top of budgets.py.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. the most a request can cost, and the longest reply a limit allows
  2. hold on every meter or on none, then settle
  3. the first rung of the ladder that fits
  4. the sentence the user reads
  5. many requests at once: check first, or hold first
  6. one script and three ways to limit the day
  7. holds that were forgotten
  8. "too fast" and "no more money" have the same status
  9. what a user limit does to ordinary people
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from budgets import DOLLAR, PRICES, Ledger, choose, clock, dollars, message, run_day, rush, worst


def longest_reply(limit, model, tokens_in):
    price_in, price_out = PRICES[model]
    return max(0, int((limit - tokens_in * price_in) / price_out))


def step_1():
    caps = [longest_reply(20_000, "large", n) for n in (3_000, 8_000, 40_000)]
    print("1. worst case:", worst("large", 3_000, 500), "and", worst("small", 800, 250), "· reply caps for 2 cents:", caps)
    assert (worst("large", 3_000, 500), worst("small", 800, 250)) == (11_000, 205)
    assert caps == [1_400, 400, 0]


def step_2():
    ledger = Ledger({"user:ana": 100_000, "feature:chat": 15_000_000, "all": 20_000_000})
    meters = list(ledger.limits)
    said = [ledger.hold(meters, 11_000) for _ in range(10)]
    assert said == [None] * 9 + ["user:ana"]
    assert set(ledger.held.values()) == {99_000}                 # the refusal left nothing on the other meters
    for _ in range(9):
        ledger.settle(meters, 11_000, 8_000)
    print("2. nine held, the tenth refused by", said[-1], "· room after the replies:", ledger.room("user:ana"))
    assert ledger.room("user:ana") == 28_000


def step_3():
    print("3. the ladder")
    got = []
    for user, everybody in ((0, 0), (70_000, 0), (75_000, 0), (99_900, 0), (0, 16_000_000)):
        ledger = Ledger({"user:ana": 100_000, "all": 20_000_000})
        ledger.spent.update({"user:ana": user, "all": everybody})
        got.append(choose(ledger, ["user:ana", "all"]))
        print(f"   user {user:>6,}, all {everybody:>10,}: {got[-1]}")
    assert got == [("large", 11_000, None), ("small", 205, "user:ana"), ("small", 205, "user:ana"), ("saved", 0, "user:ana"),
                   ("small", 205, "all")]


def step_4():
    print("4. the sentence")
    for rung, meter in (("large", None), ("small", "user:ana"), ("small", "all"), ("saved", "user:ana"), ("saved", "feature:chat")):
        print(f"   {rung:<6} {str(meter):<13} {message(rung, meter)}")
    assert message("large", None) is None and "not about your account" in message("saved", "feature:user-reports")


def step_5():
    first, second = Ledger({"all": 500_000}), Ledger({"all": 500_000})

    def add(amount, used):
        first.spent["all"] += used

    check = rush(first, lambda amount: first.spent["all"] < first.limits["all"], add)
    held = rush(second, lambda amount: second.hold(["all"], amount) is None, lambda amount, used: second.settle(["all"], amount, used))
    print(f"5. limit $0.50, 50 in flight: check first {dollars(check[2])}, hold first {dollars(held[2])}")
    assert check == (105, 95, 966_480) and held == (45, 155, 402_200)


def step_6():
    print("6. the day of the script")
    want = {"no limit": (1_580, 0, 0, "$42.33", "$28.12", "never"),
            "$20, refuse": (790, 0, 790, "$19.99", "$12.89", "14:58"),
            "$20, ladder": (650, 930, 0, "$16.45", "$10.45", "13:40"),
            "$20 and $0.10 a user": (1_580, 0, 0, "$14.31", "$0.10", "never")}
    settings = [{}, dict(everyone=20, step_down=False), dict(everyone=20), dict(everyone=20, per_user=0.10)]
    for (name, numbers), chosen in zip(want.items(), settings):
        r = run_day(**chosen)
        got = (r["large"], r["small"], r["refused"], dollars(r["spent"]), dollars(r["script"]), clock(r["first_no"]))
        print(f"   {name:<21}", *got)
        assert got == numbers and r["questions"] == 1_580
    assert dollars(run_day(script=False)["spent"]) == "$14.21"


def sweep(ledger, holds, now, after=120):
    old = [rid for rid, h in holds.items() if now - h["at"] > after]
    for rid in old:
        h = holds.pop(rid)
        ledger.settle(h["names"], h["amount"], h["amount"])      # the vendor may have billed it: book the worst case
    return old


def step_7():
    ledger, holds = Ledger({"user:ana": 100_000}), {}
    for rid, at in (("q1", 0), ("q2", 100), ("q3", 290)):
        ledger.hold(["user:ana"], 11_000)
        holds[rid] = {"at": at, "names": ["user:ana"], "amount": 11_000}
    ended = sweep(ledger, holds, now=300)
    print("7. forgotten holds ended:", ended, "· spent", ledger.spent["user:ana"], "· held", ledger.held["user:ana"])
    assert ended == ["q1", "q2"] and ledger.spent["user:ana"] == 22_000 and ledger.held["user:ana"] == 11_000


MONEY_CODES = {"enforced_spend_limit_reached", "organization_spend_limit_exceeded", "project_spend_limit_exceeded",
               "api_key_spend_limit_exceeded", "organization_usage_limit_exceeded", "credit_balance_exhausted"}


def stops(error):
    if error["code"] in MONEY_CODES:
        return True
    return error["status"] == 400 and error["message"].startswith("You have reached your specified")


def step_8():
    errors = [(429, None, "too many tokens this minute"), (429, "enforced_spend_limit_reached", ""), (429, "project_spend_limit_exceeded", ""),
              (400, None, "You have reached your specified workspace API usage limits."), (400, None, "max_tokens: Field required")]
    got = [stops(dict(zip(("status", "code", "message"), e))) for e in errors]
    print("8. out of money?", got)
    assert got == [False, True, True, True, False]


def step_9():
    per_user = {}
    for row in run_day(script=False)["rows"]:
        per_user[row["user"]] = per_user.get(row["user"], 0) + row["used"]
    costs = sorted(per_user.values())
    touched = {limit: len({r["user"] for r in run_day(per_user=limit, script=False)["rows"] if r["rung"] != "large"})
               for limit in (0.04, 0.06, 0.08, 0.10)}
    print("9. cents per person and day:", [round(costs[i] / 10_000, 1) for i in (200, 396, -1)], "· people stepped down:", touched)
    assert [round(costs[i] / 10_000, 1) for i in (200, 396, -1)] == [3.5, 6.8, 6.9]
    assert touched == {0.04: 226, 0.06: 136, 0.08: 33, 0.10: 0} and costs[-1] < 0.08 * DOLLAR


if __name__ == "__main__":
    for step in (step_1, step_2, step_3, step_4, step_5, step_6, step_7, step_8, step_9):
        step()
    print("\nAll checks passed.")
