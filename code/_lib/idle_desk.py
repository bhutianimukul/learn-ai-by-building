# Supplied for the lesson "Queues, serverless against always-on" (12-production/queues-serverless-and-always-on).
#
# A SIMULATED day of a small AI tool on a rented GPU. No model runs and nothing is rented: the clock is a number, and
# nothing is random. What is real and what we chose:
#
#   the prices   Runpod, one H100, read on 26 December 2026: $4.39 an hour on demand, $5.89 an hour serverless
#   the day      180 requests, most of them in office hours. Chosen by us
#   one answer   10 s of work. One GPU answers up to 16 at once, each at the same speed. Chosen by us
#   cold start   90 s from "a worker starts" to "it can answer". Chosen by us. These seconds are billed
#
# Standard library only.
import math

ALWAYS, SERVERLESS = 4.39, 5.89            # US dollars for one GPU hour
WORK, COLD, SEATS = 10, 90, 16             # seconds, seconds, answers at once
DAY = 24 * 3600
PER_HOUR = [0, 0, 0, 0, 0, 0, 1, 3, 12, 20, 22, 18, 10, 16, 22, 20, 16, 10, 4, 2, 2, 1, 1, 0]


def make_day(per_hour=PER_HOUR, times=1):
    """Arrival times in seconds. Spread unevenly inside each hour, and the same on every run."""
    day, k = [], 0
    for hour, n in enumerate(per_hour):
        for _ in range(n * times):
            k += 1
            day.append(hour * 3600 + int((k * 0.6180339887) % 1 * 3600))
    return sorted(day)


REQUESTS = make_day()


# ---------- working versions of what the lesson builds ----------

def dollars(seconds, rate):
    return seconds / 3600 * rate


def one_day(arrivals, keep, cold=COLD, work=WORK):
    """One serverless GPU. It wakes for a request, and sleeps after `keep` seconds without work."""
    starts, billed, waits = 0, 0, []
    woke, ready, sleeps = 0, 0, -1                  # it is asleep when the day begins
    for t in arrivals:
        if t > sleeps:                              # asleep: a cold start
            billed += max(0, sleeps - woke)         # close the bill of the last time it was awake
            starts += 1
            woke, ready = t, t + cold
            sleeps = ready
        begin = max(t, ready)
        waits.append(begin - t)
        sleeps = max(sleeps, begin + work + keep)
    billed += max(0, sleeps - woke)
    return {"starts": starts, "billed": billed, "waits": waits}


def in_batches(arrivals, every, cold=COLD, work=WORK, seats=SEATS):
    """A queue. Every `every` seconds one worker wakes, empties the line and stops. Nothing waits for more work."""
    billed, runs, delays = 0, 0, []
    for start in range(every, DAY + every, every):
        jobs = [t for t in arrivals if start - every <= t < start]
        if not jobs:
            continue
        runs += 1
        billed += cold + math.ceil(len(jobs) / seats) * work
        for i, t in enumerate(jobs):
            delays.append(start + cold + (i // seats + 1) * work - t)
    return {"runs": runs, "billed": billed, "delays": delays}


# ---------- helpers for the cells ----------

def percentile(values, p):
    ordered = sorted(values)
    return ordered[max(1, math.ceil(p * len(ordered) / 100)) - 1]


def busiest(arrivals, stay):
    """The most requests inside one GPU at any moment, when each stays `stay` seconds."""
    return max(sum(1 for s in arrivals if t - stay < s <= t) for t in arrivals)


def line(name, cost, wait):
    print(f"{name:<26} ${cost:>7.2f} a day   95 in 100 wait at most {wait:>5} s")
