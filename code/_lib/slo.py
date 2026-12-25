# Supplied for the lesson "Alerts worth waking up for" (12-production/alerts-worth-waking-for).
#
# Burn rates and alert rules, and a few SIMULATED nights to try them on. No service and no model runs.
#
# A night is a list of minutes. Each minute is (events, bad events). We invented every number:
#
#   traffic        1,000 requests a minute, day and night
#   "answered"     a request is bad when it fails or takes more than 10 seconds. Normally 1 in 1,000
#   "right"        20 answers a minute (2 in 100) are judged by a check. Normally 1 of the 20 is wrong
#   before         three normal days come first, so that every window is full
#
# An SLO is given in percent: 99.5 means that 99.5 of 100 events must be good.
# The windows and burn rates 14.4, 6 and 1 are the starting points of Google's SRE Workbook, chapter 5.
# Standard library only.
from itertools import accumulate

DAY = 24 * 60
BEFORE = 3 * DAY                               # minutes of normal service before the incident
PERIOD_HOURS = 30 * 24                         # the SLO is measured over 30 days
SLO = {"answered": 99.5, "right": 90}
NORMAL = {"answered": (1000, 1), "right": (20, 1)}


def night(answered_bad=None, right_bad=None, minutes=60, after=120):
    """Minutes of normal service, then an incident of `minutes`, then `after` normal minutes.

    answered_bad: bad requests in 1,000 while it lasts. right_bad: wrong answers in 20 judged ones.
    """
    out = {}
    for name, bad in (("answered", answered_bad), ("right", right_bad)):
        total, usual = NORMAL[name]
        during = usual if bad is None else bad
        out[name] = [(total, usual)] * BEFORE + [(total, during)] * minutes + [(total, usual)] * after
    return out


NIGHTS = {
    "provider down for 3 minutes": night(answered_bad=1000, minutes=3),
    "bad deploy, 1 in 5 fails": night(answered_bad=200, minutes=90),
    "slow leak, 1.5 in 100 fail": night(answered_bad=15, minutes=2 * DAY),
    "bad prompt, half are wrong": night(right_bad=10, minutes=10 * 60),
}


def burn(events, now, minutes, slo):
    """How many times faster than allowed the budget was spent in the last `minutes`, seen at minute `now`."""
    window = events[max(0, now - minutes):now]
    total, bad = sum(t for t, _ in window), sum(b for _, b in window)
    return 100 * bad / total / (100 - slo) if total else 0.0


def fires(events, now, long, short, threshold, slo):
    """True when both windows burn faster than the threshold."""
    return burn(events, now, long, slo) > threshold and burn(events, now, short, slo) > threshold


def when(events, long, short, threshold, slo, start=BEFORE):
    """(first minute, last minute) in which the rule fires, counted from the start of the incident. Or None.

    The same rule as `fires`, with running totals, so that three days of minutes are quick to scan.
    """
    totals = [0, *accumulate(t for t, _ in events)]
    bads = [0, *accumulate(b for _, b in events)]

    def rate(now, minutes):
        a = max(0, now - minutes)
        total = totals[now] - totals[a]
        return 100 * (bads[now] - bads[a]) / total / (100 - slo) if total else 0.0

    on = [now - start for now in range(start, len(events) + 1)
          if rate(now, long) > threshold and rate(now, short) > threshold]
    return (on[0], on[-1]) if on else None


def spent(events, slo, start=BEFORE, until=None):
    """The share of a 30-day budget, in percent, that went between the start of the incident and `until`."""
    part = events[start:None if until is None else start + until]
    per_minute = events[0][0]
    budget = per_minute * PERIOD_HOURS * 60 * (100 - slo) / 100
    return 100 * sum(b for _, b in part) / budget


def rng(seed):
    """mulberry32: a small random generator. Returns a function that gives numbers from 0 up to 1."""
    mask = 0xFFFFFFFF
    state = seed & mask

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & mask
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & mask
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & mask)) & mask
        return ((t ^ (t >> 14)) & mask) / 4294967296
    return draw


def quiet_service(days=30, per_hour=10, bad_in_1000=2, seed=3):
    """A healthy service with little traffic: one (events, bad events) for every minute."""
    draw = rng(seed)
    out = []
    for minute in range(days * DAY):
        asked = minute % (60 // per_hour) == 0
        out.append((1, int(draw() * 1000 < bad_in_1000)) if asked else (0, 0))
    return out


def separate_alarms(events, long, short, threshold, slo, at_least=1):
    """How many separate times the rule starts to fire. `at_least`: bad events the long window must hold."""
    count, on = 0, False
    for now in range(long, len(events) + 1):
        bad = sum(b for _, b in events[now - long:now])
        firing = bad >= at_least and fires(events, now, long, short, threshold, slo)
        count += firing and not on
        on = firing
    return count
