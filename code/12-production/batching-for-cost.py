"""Save 3, batching: move the work that can wait to a batch API, and still have it in the morning.

Run:  python batching-for-cost.py

No key needed, nothing is sent anywhere. Needs only the Python standard library.

The batch service is a SIMULATION with invented waiting times (code/_lib/batch_desk.py lists them). The prices are
from the vendors' pages on 2026-12-26. The volumes are invented.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 to 9 in Go deeper:
  1. which jobs can wait, and what half price does to the whole bill
  2. cut a job into batches that respect both limits
  3. join results by id, and sort the failures
  4. a night with a deadline
  5. match by position
  6. a batch against a live request with a warm cache
  7. one large batch or many small ones
  8. a crash between sending and saving
  9. the cheapest lane that is still safe
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from batch_desk import (CALLS, DAY, EMPTY, JOBS, LIVE_COST, Service, call_requests, cost, make_batches, minutes_taken,
                        night, rng, sort_out)


# ----- 6. cache or batch --------------------------------------------------------------------------

def request_cost(hit_rate, half, shared=20000, own=500, out=100, price=(2.00, 10.00), read=0.05, write=1.25):
    """Average cost of one request. hit_rate None: no caching at all."""
    factor = 1 if hit_rate is None else hit_rate * read + (1 - hit_rate) * write
    full = (shared * factor * price[0] + own * price[0] + out * price[1]) / 1e6
    return full / 2 if half else full


# ----- 7. the size of a batch ---------------------------------------------------------------------

def readable_at(kind, size, hours=10, nights=20):
    """Share of the requests whose batch has ended after `hours`, when nobody cancels anything."""
    readable = 0
    for seed in range(nights):
        draw = rng(seed)
        for _ in range(CALLS // size):
            readable += size * (max(minutes_taken(kind, draw(), draw()) for _ in range(size)) <= hours * 60)
    return readable / (nights * CALLS)


# ----- 8. a crash ---------------------------------------------------------------------------------

def after_restart(row, listed):
    """row: what we wrote down about this chunk. listed: the vendor's batches, as {id, created, requests}."""
    if row is None:
        return "send", None
    if row.get("batch"):
        return "collect", row["batch"]
    ours = [b["id"] for b in listed if b["created"] >= row["at"] and b["requests"] == row["requests"]]
    if len(ours) == 1:
        return "collect", ours[0]
    return ("ask a person", None) if ours else ("send", None)


# ----- 9. lanes -----------------------------------------------------------------------------------

LANES = [("live", 0, 1.00), ("2-hour window", 2, 0.70), ("8-hour window", 8, 0.60), ("batch", 24, 0.50)]


def cheapest_lane(hours_left, redo_hours):
    """The cheapest lane that leaves time to do everything again, live."""
    safe = [lane for lane in LANES if lane[1] == 0 or lane[1] + redo_hours <= hours_left]
    return min(safe, key=lambda lane: lane[2])[0]


def main():
    print("1. One day at full price")
    total = sum(cost(j) for j in JOBS)
    waits = sum(cost(j) for j in JOBS if j["wait_hours"] >= 2)
    for j in JOBS:
        print(f"   {j['name']:18} {j['requests']:6} requests  ${cost(j):7.2f}  may wait {j['wait_hours']} h")
    print(f"   all ${total:.2f}, can wait ${waits:.2f}, saved ${waits / 2:.2f} = {waits / 2 / total:.1%} of the bill")
    assert [round(cost(j), 2) for j in JOBS] == [220.0, 68.0, 6.6, 44.0, 120.0]
    assert (round(total, 2), round(waits, 2), round(waits / 2, 2)) == (458.6, 170.6, 85.3)
    assert round(100 * waits / 2 / total, 1) == 18.6

    print("\n2. 60,000 tickets of 4,500 bytes")
    tickets = [4500] * 60000
    for vendor, limits in (("Anthropic", (100_000, 256_000_000)), ("OpenAI", (50_000, 200_000_000))):
        print(f"   {vendor}: {make_batches(tickets, *limits)}")
    assert make_batches(tickets, 100_000, 256_000_000) == [56888, 3112]
    assert make_batches(tickets, 50_000, 200_000_000) == [44444, 15556]
    assert make_batches([], 5, 5) == [] and make_batches([9], 5, 5) == [1]

    print("\n3. One quiet night, read and sorted")
    requests = call_requests()
    service = Service("quiet", 0)
    name = service.submit(requests)
    lines = service.results(name, 60)
    done, again, fix = sort_out(requests, lines)
    print(f"   {len(done)} done, {len(again)} to send again, {len(fix)} to fix: {fix}")
    assert (len(done), len(again), fix) == (1989, 8, [f"call-{i:04}" for i in EMPTY])

    print("\n4. 100 nights of each kind: 2,000 summaries, sent at 22:00, needed at 08:00")
    print(f"   live, all of them: ${CALLS * LIVE_COST:.2f}")
    table = {}
    for kind in ("quiet", "busy", "jammed"):
        for switch in (False, True):
            runs = [night(kind, seed, switch=switch, requests=requests) for seed in range(100)]
            late = sum(r["in_time"] < CALLS - len(EMPTY) for r in runs)
            table[kind, switch] = (late, round(sum(r["cost"] for r in runs) / 100, 2), round(sum(r["live"] for r in runs) / 100))
            print(f"   {kind:7} {'cancel at 07:30' if switch else 'just wait':16} late on {late:3} nights, "
                  f"${table[kind, switch][1]:.2f} a night, {table[kind, switch][2]} done live")
    assert table == EXPECTED, table

    print("\n5. The same results, matched by position")
    good = [line for line in lines if line["result"]["type"] == "succeeded"]
    wrong = sum(line["custom_id"] != r["custom_id"] for r, line in zip(requests, lines))
    print(f"   {len(lines)} lines for {len(requests)} calls, {wrong} on the wrong call")
    assert len(lines) == len(requests) and len(good) == 1989 and wrong == 1999, wrong

    print("\n6. 20,000 shared tokens, 500 of its own, 100 out, Sonnet 5.6")
    rows = [("live, no cache", None, False), ("live, 95% hits", 0.95, False), ("batch, no cache", None, True),
            ("batch, 30% hits", 0.30, True), ("batch, 98% hits", 0.98, True)]
    for label, hits, half in rows:
        print(f"   {label:16} ${1000 * request_cost(hits, half):6.2f} for 1,000 requests")
    assert [round(1000 * request_cost(h, b), 2) for _, h, b in rows] == [42.0, 6.4, 21.0, 18.8, 2.48]
    even = next(h / 1000 for h in range(1001) if request_cost(h / 1000, True) <= request_cost(0.95, False))
    print(f"   the batch is cheaper from {even:.1%} hits")
    assert round(even, 3) == 0.817

    print("\n7. A busy night, nobody cancels: readable after 10 hours")
    shares = {size: readable_at("busy", size) for size in (2000, 500, 100, 20)}
    for size, share in shares.items():
        print(f"   batches of {size:4}: {share:.0%}")
    assert [round(100 * s) for s in shares.values()] == SHARES, shares

    print("\n8. After a crash")
    row = {"at": 600, "requests": 2000, "batch": None}
    listed = [{"id": "b1", "created": 590, "requests": 2000}, {"id": "b2", "created": 601, "requests": 2000}]
    print("  ", after_restart(None, listed), after_restart(row, listed), after_restart(row, listed[:1]))
    assert after_restart(None, listed) == ("send", None) and after_restart(row, listed) == ("collect", "b2")
    assert after_restart(row, listed[:1]) == ("send", None) and after_restart({**row, "batch": "b9"}, []) == ("collect", "b9")
    assert after_restart(row, listed + [{"id": "b3", "created": 700, "requests": 2000}])[0] == "ask a person"

    print("\n9. The cheapest safe lane, 1 hour to do it live")
    picks = {hours: cheapest_lane(hours, 1) for hours in (1, 3, 8, 10, 24, 48)}
    print("  ", picks)
    assert list(picks.values()) == ["live", "2-hour window", "2-hour window", "8-hour window", "8-hour window", "batch"]

    assert DAY == 24 * 60 and math.isclose(LIVE_COST, 0.022)
    print("\nall numbers of the lesson check out")


# (nights that were late, dollars a night, summaries done live) for each kind of night and each rule
EXPECTED = {("quiet", False): (0, 22.08, 10), ("quiet", True): (0, 22.08, 10),
            ("busy", False): (100, 22.08, 10), ("busy", True): (0, 22.18, 19),
            ("jammed", False): (100, 30.86, 808), ("jammed", True): (0, 38.75, 1526)}
SHARES = [0, 8, 62, 91]

if __name__ == "__main__":
    main()
