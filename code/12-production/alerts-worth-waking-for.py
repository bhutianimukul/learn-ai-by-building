"""Alerts worth waking up for: targets, burn rates, and three alerts tested on four nights.

Run:  python alerts-worth-waking-for.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/slo.py from this repository.

The nights are a SIMULATION: traffic, failures and wrong answers are invented. The method and the
burn rates 14.4, 6 and 1 are from Google's Site Reliability Workbook, chapter 5, read on 2026-12-26.
The rule for wrong answers is this lesson's own.

The steps, as in the lesson:
  1. two indicators from one table of requests
  2. the burn rate
  3. an alert on two windows
  4. three alerts, four nights
  5. a copied rule that can never fire, and a quiet service
  6. where 14.4 comes from, and how many answers must be judged
"""
import sys
from math import comb
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from slo import BEFORE, DAY, NIGHTS, SLO, burn, fires, night, quiet_service, separate_alarms, spent, when


def heading(text):
    print(f"\n--- {text}")


# ----- 1. two indicators -----------------------------------------------------------------------

heading("1. answered, and right")
rows = [(200, 2100, "pass"), (200, 3400, None), (200, 1900, "fail"), (503, 60, None), (200, 2700, "pass"),
        (200, 14000, None), (200, 2200, "fail"), (200, 2500, None), (200, 3100, "pass"), (200, 2000, None)]
judged = [verdict for _, _, verdict in rows if verdict is not None]
status_200 = 100 * sum(status == 200 for status, _, _ in rows) / len(rows)
answered = 100 * sum(status == 200 and ms <= 10_000 for status, ms, _ in rows) / len(rows)
right = 100 * judged.count("pass") / len(judged)
print(f"status 200: {status_200}   answered: {answered}   right: {right}")
assert (status_200, answered, right) == (90, 80, 60)


# ----- 2. the burn rate ------------------------------------------------------------------------

heading("2. burn rates against an SLO of 99.5%")
for bad, expected, hours in [(1, 0.2, 3600), (5, 1, 720), (15, 3, 240), (200, 40, 18), (1000, 200, 3.6)]:
    rate = burn([(1000, bad)] * 60, 60, 60, 99.5)
    print(f"{bad:5} bad in 1,000: burn rate {rate:6.1f}, the month's budget lasts {720 / rate:7.1f} hours")
    assert abs(rate - expected) < 1e-9 and abs(720 / rate - hours) < 1e-6
assert round(43_200_000 * 0.5 / 100) == 216_000


# ----- 3. two windows --------------------------------------------------------------------------

heading("3. 40 bad minutes, 20 in 100 fail")
events = night(answered_bad=200, minutes=40)["answered"]
for minute in (5, 21, 22, 40, 43, 44, 78, 79):
    now = BEFORE + minute
    print(f"minute {minute:2}: last hour {burn(events, now, 60, 99.5):5.1f}   last 5 minutes {burn(events, now, 5, 99.5):5.1f}   ",
          "PAGE" if fires(events, now, 60, 5, 14.4, 99.5) else "-")
assert when(events, 60, 5, 14.4, 99.5) == (22, 43)
assert when(events, 60, 60, 14.4, 99.5) == (22, 78)                # the long window alone


# ----- 4. three alerts, four nights ------------------------------------------------------------

RULES = [
    ("answered", "page", 60, 5, 14.4),
    ("answered", "page", 360, 30, 6),
    ("right", "page", 60, 5, 30 / 10),                             # more than 30 in 100 wrong, 10 allowed
    ("answered", "ticket", 3 * DAY, 360, 1),
    ("right", "ticket", 3 * DAY, 360, 1),
]
heading("4. what each night deserves")
expected = {
    "provider down for 3 minutes": ("sleep", []),
    "bad deploy, 1 in 5 fails": ("page", [22, 53, 87]),
    "slow leak, 1.5 in 100 fail": ("ticket", [1235]),
    "bad prompt, half are wrong": ("page", [34, 481]),
}
for name, incident in NIGHTS.items():
    hits = [(action, when(incident[ind], long, short, limit, SLO[ind])) for ind, action, long, short, limit in RULES]
    hits = [(action, hit[0]) for action, hit in hits if hit]
    actions = [action for action, _ in hits]
    verdict = "page" if "page" in actions else "ticket" if "ticket" in actions else "sleep"
    print(f"{name}: {verdict:6} {hits}")
    assert (verdict, [minute for _, minute in hits]) == expected[name]
cost = spent(NIGHTS["provider down for 3 minutes"]["answered"], 99.5, until=3)
print(f"three minutes of total failure: {cost:.1f}% of the month's budget")
assert round(cost, 1) == 1.4


# ----- 5. two ways to get it wrong -------------------------------------------------------------

heading("5. every answer wrong, SLO 90%")
all_wrong = night(right_bad=20, minutes=120)["right"]
print("copied rule, 14.4:", when(all_wrong, 60, 5, 14.4, 90), "  our rule, 3:", when(all_wrong, 60, 5, 3, 90))
assert when(all_wrong, 60, 5, 14.4, 90) is None and when(all_wrong, 60, 5, 3, 90)[0] == 16

heading("5. a healthy service with 10 requests an hour")
quiet = quiet_service(days=30, per_hour=10, bad_in_1000=2)
failed = sum(bad for _, bad in quiet)
pages = [separate_alarms(quiet, 60, 5, 14.4, 99.5, at_least=n) for n in (1, 2)]
print(f"{sum(total for total, _ in quiet)} requests, {failed} failed, {pages[0]} pages, {pages[1]} when 2 failures are needed")
assert (failed, pages) == (18, [18, 0])


# ----- 6. the arithmetic behind the rules ------------------------------------------------------

heading("6. share of the budget, hours, burn rate")
for share, hours, expected_rate in [(0.02, 1, 14.4), (0.05, 6, 6), (0.10, 72, 1)]:
    print(f"{share:4.0%} in {hours:2} h: {share * 720 / hours:.1f}")
    assert abs(share * 720 / hours - expected_rate) < 1e-9
for bad, expected_minutes in [(100, 4.3), (20, 21.6), (8, 54.0)]:
    assert round(60 * 14.4 / (bad / 0.5), 1) == expected_minutes


def chance_above(limit_percent, n, p):
    """The chance that more than limit_percent of n judged answers are wrong."""
    return sum(comb(n, k) * p**k * (1 - p)**(n - k) for k in range(n + 1) if 100 * k > limit_percent * n)


heading("6. alarms by luck in 1,000 hours, and how often a real collapse is noticed")
for n, luck, noticed in [(5, 81.46, 81.2), (10, 12.80, 82.8), (20, 2.39, 94.2), (60, 0.00, 99.9), (200, 0.00, 100.0)]:
    a, b = 1000 * chance_above(30, n, 0.10), 100 * chance_above(30, n, 0.50)
    print(f"{n:4} judged an hour: {a:6.2f}   {b:5.1f}%")
    assert (round(a, 2), round(b, 1)) == (luck, noticed)

# The harder exercises of the lesson, so that their answers stay true.
for bad, page, ticket in [(8, 43, 618), (7, 51, 721), (6, None, 865)]:
    wrong = night(right_bad=bad, minutes=2 * DAY)["right"]
    hit = when(wrong, 60, 5, 3, 90)
    assert (hit and hit[0], when(wrong, 3 * DAY, 360, 1, 90)[0]) == (page, ticket)
flapping = [(1000, 1)] * BEFORE + ([(1000, 1000)] * 3 + [(1000, 1)] * 57) * 24
assert when(flapping, 60, 5, 14.4, 99.5) is None
assert when(flapping, 360, 30, 6, 99.5)[0] == 182 and when(flapping, 3 * DAY, 360, 1, 99.5)[0] == 303

print("\nall checks passed")
