"""Time series: three forecasts, a split that respects time, and four ways to fool yourself.

Run:  python time-series.py          no key, no network, about a second

Needs only the Python standard library, and code/_lib/day_counts.py from this repository.
All data is made up: twelve weeks of daily requests, in thousands, with a planted rule.

  1. three forecasts of two weeks
  2. many cuts inside the known ten weeks, then one final test
  3. a shuffled test against a test on the future
  4. a new customer on day 60
  5. a column that will not be there on the day
  6. a range instead of one number
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from day_counts import (AHEAD, CUT, DAYS, calendar_row, dot, fit, mae, naive, new_customer,
                        regression, seasonal_naive)

METHODS = [naive, seasonal_naive, regression]


def backtest(days, method, first, ahead):
    """One score per cut. Each cut knows only the days before it."""
    return [mae(days[cut:cut + ahead], method(days[:cut], ahead))
            for cut in range(first, len(days) - ahead + 1)]


def closest(days, known, day):
    """The average of the two known days with the same weekday that lie closest in time."""
    same = sorted((d for d in known if d % 7 == day % 7), key=lambda d: (abs(d - day), d))
    return sum(days[d] for d in same[:2]) / 2


def shuffled_score(days, seed):
    ids = list(range(len(days)))
    random.Random(seed).shuffle(ids)
    test, known = ids[:AHEAD], ids[AHEAD:]
    return mae([days[d] for d in test], [closest(days, known, d) for d in test])


def step_regression(known, ahead, start=60):
    """The calendar, and one more column: 1 from the day the customer arrived."""
    row = lambda d: calendar_row(d) + [1 if d >= start else 0]
    weights = fit([row(d) for d in range(len(known))], known)
    return [dot(row(d), weights) for d in range(len(known), len(known) + ahead)]


def corrected(known, ahead):
    """Last week's value plus yesterday's surprise. Beyond day one, yesterday is our own forecast."""
    seen = list(known)
    for _ in range(ahead):
        seen.append(seen[-7] + seen[-1] - seen[-8])
    return seen[len(known):]


def corrected_with_truth(days, cut, ahead):
    """The same rule, scored with the real yesterday every day. In production nobody has it."""
    return [days[d - 7] + days[d - 1] - days[d - 8] for d in range(cut, cut + ahead)]


def error_range(days, method, first, ahead, share=0.8):
    """The range that held the middle 80% of truth minus guess, over all cuts."""
    errors = sorted(t - g for cut in range(first, len(days) - ahead + 1)
                    for t, g in zip(days[cut:cut + ahead], method(days[:cut], ahead)))
    drop = int(len(errors) * (1 - share) / 2 + 1e-9)
    return errors[drop], errors[len(errors) - 1 - drop], len(errors)


if __name__ == "__main__":
    known, truth = DAYS[:CUT], DAYS[CUT:]
    mean = sum(known) / len(known)

    print("1. two weeks ahead, from day 70. Average miss, in thousands of requests")
    print("   last week known:", known[-7:], " next week:", truth[:7])
    one = {m.__name__: round(mae(truth, m(known, AHEAD)), 1) for m in METHODS}
    print("  ", one, " always the average:", round(mae(truth, [mean] * AHEAD), 1), f"({mean:.0f})")
    week = {m.__name__: round(mae(truth[:7], m(known, 7)), 1) for m in METHODS}
    print("   first week only:", week)
    weights = fit([calendar_row(d) for d in range(CUT)], known)
    print("   growth per day:", round(weights[0], 2), " weekday levels:", [round(w) for w in weights[1:]])
    assert one == {"naive": 47.8, "seasonal_naive": 13.9, "regression": 4.8}

    print("2. all cuts inside the known ten weeks")
    for m in METHODS:
        scores = backtest(known, m, 28, AHEAD)
        print(f"   {m.__name__:15} cuts {len(scores)}  mean {sum(scores) / len(scores):.1f}  "
              f"best {min(scores):.1f}  worst {max(scores):.1f}")
    near = {m.__name__: round(sum(s) / len(s), 1) for m in METHODS for s in [backtest(known, m, 28, 1)]}
    print("   one day ahead:", near)

    print("3. shuffled against time")
    shuffles = [shuffled_score(DAYS, s) for s in range(200)]
    future = mae(truth, [closest(DAYS, range(CUT), d) for d in range(CUT, CUT + AHEAD)])
    print(f"   200 shuffles: mean {sum(shuffles) / 200:.1f}, from {min(shuffles):.1f} to {max(shuffles):.1f}. The future: {future:.1f}")
    assert future > max(shuffles) or future > 1.5 * sum(shuffles) / 200

    print("4. a new customer: 60 more a day from day 60")
    moved = new_customer(DAYS)
    for m in METHODS + [step_regression]:
        print(f"   {m.__name__:15} {mae(moved[CUT:], m(moved[:CUT], AHEAD)):.1f}")
    wrong = regression(moved[:CUT], AHEAD)
    print("   Monday:", moved[70], "regression said", round(wrong[0]))
    print("   growth it learned:", round(fit([calendar_row(d) for d in range(CUT)], moved[:CUT])[0], 2))

    print("5. yesterday as an input, two weeks ahead")
    honest, cheat = mae(truth, corrected(known, AHEAD)), mae(truth, corrected_with_truth(DAYS, CUT, AHEAD))
    print(f"   with the real yesterday {cheat:.1f}, with its own forecasts {honest:.1f}")
    pairs = [(mae(DAYS[c:c + AHEAD], corrected_with_truth(DAYS, c, AHEAD)), mae(DAYS[c:c + AHEAD], corrected(DAYS[:c], AHEAD)))
             for c in range(28, 71)]
    plain = [mae(DAYS[c:c + AHEAD], seasonal_naive(DAYS[:c], AHEAD)) for c in range(28, 71)]
    print("   over 43 cuts:", [round(sum(p[i] for p in pairs) / len(pairs), 1) for i in (0, 1)],
          " seasonal naive:", round(sum(plain) / len(plain), 1))
    flat = [v - d for d, v in enumerate(DAYS)]          # the planted growth taken out
    m = sum(flat) / len(flat)
    together = [round(sum((a - m) * (b - m) for a, b in zip(flat, flat[k:])) / sum((a - m) ** 2 for a in flat), 2) for k in range(1, 8)]
    print("   autocorrelation at 1 to 7 days:", together)

    print("6. a range")
    low, high, n = error_range(known, regression, 28, AHEAD)
    guesses = regression(known, AHEAD)
    inside = sum(g + low <= t <= g + high for t, g in zip(truth, guesses))
    print(f"   {n} errors, 80% range {low:.1f} to {high:.1f}. The final two weeks: {inside} of {AHEAD} inside")
    print("   peak forecast", round(max(guesses)), " with the range", round(max(guesses) + high), " true peak", max(truth))
    scale = mae(known[7:], known[:-7])
    print(f"   average change over a week {scale:.1f}. Scaled errors:", {k: round(v / scale, 2) for k, v in one.items()})
    assert (round(low, 1), round(high, 1), inside) == (-9.1, 6.0, 11)
