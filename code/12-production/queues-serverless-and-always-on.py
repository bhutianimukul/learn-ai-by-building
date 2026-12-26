"""Queues, serverless against always-on: what one day costs, and who waits.

Run:  python queues-serverless-and-always-on.py
      python queues-serverless-and-always-on.py keep=300 cold=350      another window, another start time

No key, no GPU, nothing is sent anywhere. Needs only the Python standard library.
The day is simulated by code/_lib/idle_desk.py with settings we chose. The two prices are real. See there.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. where the two prices meet
  2. one day on a GPU that sleeps
  3. the cheapest setting that keeps a promise
  4. the same day through a queue
  5. a health check that never lets it sleep
  6. forty requests at once
  7. how long to stay awake
  8. awake by the calendar
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from idle_desk import (ALWAYS, COLD, DAY, REQUESTS, SEATS, SERVERLESS, WORK, busiest, dollars, in_batches, line, make_day,
                       one_day, percentile)

WINDOWS = (5, 60, 300, 600, 1800, 3600)


def break_even(always, serverless):
    """The share of the day a serverless GPU may be billed before the always-on GPU is cheaper."""
    return always / serverless


def cheapest(most_waiting, arrivals=REQUESTS):
    """The cheapest choice where at most this share of the requests waits for a cold start."""
    best = ("always on", dollars(DAY, ALWAYS))
    for keep in WINDOWS:
        day = one_day(arrivals, keep)
        share = sum(w > 0 for w in day["waits"]) / len(day["waits"])
        cost = dollars(day["billed"], SERVERLESS)
        if share <= most_waiting and cost < best[1]:
            best = (f"stay awake {keep} s", cost)
    return best


def burst(requests, per_worker):
    """All at once, from zero. Workers started, seconds billed, seconds until the last answer."""
    workers = math.ceil(requests / per_worker)
    return workers, workers * (COLD + WORK + 5), COLD + WORK


def gap_cost(gap, keep, cold=COLD):
    """Seconds you pay for between two requests: waiting awake, and the cold start if it fell asleep."""
    return min(gap, keep) + (cold if gap > keep else 0)


def worst_ratio(keep, cold=COLD):
    """The worst case against somebody who knows when the next request comes."""
    return max(gap_cost(g, keep, cold) / min(g, cold) for g in range(1, 3601))


def by_calendar(start, end, keep):
    """An always-on GPU from `start` to `end` o'clock, a serverless one for the rest of the day."""
    outside = [t for t in REQUESTS if not start * 3600 <= t < end * 3600]
    night = one_day(outside, keep)
    return (end - start) * ALWAYS + dollars(night["billed"], SERVERLESS), sum(w > 0 for w in night["waits"])


def main():
    mine = dict(pair.split("=") for pair in sys.argv[1:])
    if mine:
        day = one_day(REQUESTS, int(mine.get("keep", 5)), int(mine.get("cold", COLD)))
        line("your settings", dollars(day["billed"], SERVERLESS), percentile(day["waits"], 95))
        return

    assert len(REQUESTS) == 180 and busiest(REQUESTS, COLD + WORK) == 2 and busiest(make_day(times=10), COLD + WORK) == 8
    share = break_even(ALWAYS, SERVERLESS)
    print(f"1. always on ${dollars(DAY, ALWAYS):.2f}, serverless awake all day ${dollars(DAY, SERVERLESS):.2f}, meet at {share:.1%} = {share * 24:.1f} h")
    assert (round(dollars(DAY, ALWAYS), 2), round(dollars(DAY, SERVERLESS), 2)) == (105.36, 141.36)
    assert round(share, 3) == 0.745 and round(share * 24, 1) == 17.9

    print("\n2. One day, 180 requests, 30 minutes of work")
    seen = {}
    for keep in WINDOWS:
        day = one_day(REQUESTS, keep)
        late = sum(w > 0 for w in day["waits"])
        seen[keep] = (day["starts"], round(dollars(day["billed"], SERVERLESS), 2), late)
        print(f"   stay awake {keep:>4} s: {day['starts']:>3} starts, awake {day['billed'] / 3600:>4.1f} h, ${seen[keep][1]:>5.2f}, {late:>3} of 180 wait")
    assert seen == {5: (178, 30.58, 180), 60: (139, 38.67, 139), 300: (45, 66.22, 45), 600: (13, 75.07, 13),
                    1800: (5, 89.10, 5), 3600: (2, 96.58, 2)}
    assert one_day(REQUESTS, 5)["billed"] == 18690

    print("\n3. At most this share waits:", {limit: cheapest(limit) for limit in (1.0, 0.25, 0.10, 0.05, 0.0)})
    assert cheapest(0.10)[0] == "stay awake 600 s" and cheapest(0.0)[0] == "always on"
    assert cheapest(0.05)[0] == "stay awake 1800 s"

    print("\n4. Through a queue")
    for every in (900, 3600, DAY):
        q = in_batches(REQUESTS, every)
        print(f"   every {every:>5} s: {q['runs']:>2} runs, {q['billed']:>5} s billed, ${dollars(q['billed'], SERVERLESS):.2f}, longest delay {max(q['delays'])} s")
    hourly = in_batches(REQUESTS, 3600)
    assert (hourly["runs"], hourly["billed"], round(dollars(hourly["billed"], SERVERLESS), 2), max(hourly["delays"])) == (17, 1750, 2.86, 3682)
    night = in_batches(REQUESTS, DAY)
    assert (night["runs"], night["billed"], round(dollars(night["billed"], SERVERLESS), 2)) == (1, 210, 0.34)
    assert round(dollars(in_batches(REQUESTS, 900)["billed"], SERVERLESS), 2) == 8.67

    checks = sorted(REQUESTS + list(range(0, DAY, 60)))
    kept, short = one_day(checks, 60), one_day(checks, 5)
    print(f"\n5. A check every minute: ${dollars(kept['billed'], SERVERLESS):.2f} with 60 s, ${dollars(short['billed'], SERVERLESS):.2f} and {short['starts']} starts with 5 s")
    assert kept["starts"] == 1 and round(dollars(kept["billed"], SERVERLESS), 2) == 141.38
    assert short["starts"] == 720 and round(dollars(short["billed"], SERVERLESS), 2) == 123.97

    print("6. 40 at once:", burst(40, 1), burst(40, SEATS))
    assert burst(40, 1) == (40, 4200, 100) and burst(40, 16) == (3, 315, 100)
    assert (round(dollars(4200, SERVERLESS), 2), round(dollars(315, SERVERLESS), 2)) == (6.87, 0.52)

    print("\n7. Worst case against perfect foresight:", {keep: round(worst_ratio(keep), 1) for keep in (5, 60, 90, 300, 600)})
    assert [round(worst_ratio(k), 1) for k in (5, 60, 90, 300, 600)] == [15.8, 2.5, 2.0, 4.3, 7.7]

    cost, late = by_calendar(8, 18, 5)
    print(f"8. Awake 8 to 18 by calendar: ${cost:.2f}, {late} of 180 wait")
    assert (round(cost, 2), late) == (46.31, 14)
    assert (round(by_calendar(9, 17, 5)[0], 2), by_calendar(9, 17, 5)[1]) == (41.30, 36)


if __name__ == "__main__":
    main()
