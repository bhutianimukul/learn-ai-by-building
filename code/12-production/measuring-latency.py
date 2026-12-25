"""Measuring latency: a client that times itself, and what to do with a thousand timings.

Run:  python measuring-latency.py        no key needed, nothing is sent anywhere

Needs only the Python standard library, and code/_lib/latency_sim.py from this repository.

Where the times come from. Steps 1 to 8 use a SIMULATION whose assumptions are written at the
top of latency_sim.py. No model runs and no vendor was timed. Step 9 is the only real timing:
it times a small Python function on your own machine, so its numbers differ for everybody.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. time one request: first text, end, and how it ended
  2. a percentile, by nearest rank
  3. a summary that drops warm-up and keeps the people who gave up
  4. the same numbers for each kind of request
  5. a shorter time limit makes the chart better and the product worse
  6. percentiles cannot be averaged
  7. many calls per page, and histograms you can add up
  8. how much a percentile moves, and the client that waits politely
  9. real timing of code on this machine
"""

import math
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from latency_sim import (CUT_PLAN, GOOD_PLAN, REFUSED_PLAN, FakeClock, fake_stream, mean, rng, seconds, simulate)


# ----- 1. time one request ---------------------------------------------------------------------

def measure(open_stream, clock):
    """Never raises for a request that failed: a failure has a duration too."""
    sent = clock()
    first, tokens, outcome = None, 0, "ok"
    try:
        for event in open_stream():
            if event["type"] == "text":
                if first is None:
                    first = clock()
                tokens += event["tokens"]
    except TimeoutError:
        outcome = "timeout"
    except ConnectionError:
        outcome = "error"
    done = clock()
    return {"outcome": outcome, "ttft_ms": None if first is None else first - sent,
            "total_ms": done - sent, "tokens": tokens,
            "tokens_per_second": tokens * 1000 / (done - first) if outcome == "ok" and first is not None else None}


# ----- 2. a percentile -------------------------------------------------------------------------

def percentile(values, p):
    """Nearest rank: the smallest value that at least p in 100 of the values do not exceed."""
    ordered = sorted(values)
    rank = max(1, math.ceil(p * len(ordered) / 100))
    return ordered[rank - 1]


# ----- 3. a summary ----------------------------------------------------------------------------

def summarise(rows, warmup=0):
    kept = rows[warmup:]
    waits = [r["total_ms"] for r in kept if r["outcome"] != "error"]      # a timeout is a wait. A refusal is not
    return {"sent": len(kept),
            "errors": sum(r["outcome"] == "error" for r in kept),
            "timeouts": sum(r["outcome"] == "timeout" for r in kept),
            **{f"p{p}": percentile(waits, p) for p in (50, 95, 99)}}


# ----- 4. one group at a time ------------------------------------------------------------------

def by_group(rows, key, field):
    groups = {}
    for row in rows:
        if row[field] is not None:
            groups.setdefault(row[key], []).append(row[field])
    return {name: {"n": len(v), "p50": percentile(v, 50), "p95": percentile(v, 95)} for name, v in groups.items()}


# ----- 7. fan-out and histograms ---------------------------------------------------------------

def chance_of_slow(calls, slow_share):
    return 1 - (1 - slow_share) ** calls


BOUNDS = [250, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000]


def to_histogram(values, bounds=BOUNDS):
    counts = [0] * len(bounds)
    for v in values:
        counts[next(i for i, top in enumerate(bounds) if v <= top)] += 1
    return counts


def bucket_of_percentile(counts, p, bounds=BOUNDS):
    """The bucket (low, high) that holds the p-th percentile."""
    rank = max(1, math.ceil(p * sum(counts) / 100))
    seen = 0
    for i, count in enumerate(counts):
        seen += count
        if seen >= rank:
            return (bounds[i - 1] if i else 0, bounds[i])


# ----- 8. a client that waits, and one that does not -------------------------------------------

def freeze_test(closed):
    """A server answers in 100 ms, but stands still from second 30 to second 40. The test lasts 60 s."""
    waits, now = [], 0
    while now < 60_000:
        starts = 40_000 if 30_000 <= now < 40_000 else now
        done = starts + 100
        waits.append(done - now)
        now = done if closed else now + 100          # closed: send the next after the reply. open: every 100 ms
    return waits


# ----- 9. real timing --------------------------------------------------------------------------

def make_writer():
    table = {}

    def write(words=40):
        """A toy that streams words. Its first request also builds a table, as a cold service would."""
        if not table:
            for i in range(200_000):
                table[i] = i * i % 97
        yield {"type": "start"}
        for i in range(words):
            sum(table[(i * k) % 200_000] for k in range(400))
            yield {"type": "text", "tokens": 1}
        yield {"type": "end"}
    return write


def main():
    print("1. three requests, timed")
    for name, plan in (("good", GOOD_PLAN), ("cut", CUT_PLAN), ("refused", REFUSED_PLAN)):
        clock = FakeClock()
        got = measure(fake_stream(clock, plan), clock)
        print(f"   {name:8}", got)
        if name == "good":
            assert got == {"outcome": "ok", "ttft_ms": 800, "total_ms": 1300, "tokens": 21, "tokens_per_second": 42.0}
        if name == "cut":
            assert (got["outcome"], got["ttft_ms"], got["total_ms"]) == ("timeout", 800, 30_000)

    print("2. a thousand simulated requests")
    rows = simulate()
    waits = [r["total_ms"] for r in rows if r["outcome"] != "error"]
    print(f"   {len(waits)} answered. mean {seconds(mean(waits))}", *(f"p{p} {seconds(percentile(waits, p))}" for p in (50, 95, 99)))
    print("   slower than the mean:", sum(w > mean(waits) for w in waits))
    calm = [r["total_ms"] for r in simulate(slow_pct=0) if r["outcome"] != "error"]
    print(f"   without busy moments: mean {seconds(mean(calm))}", *(f"p{p} {seconds(percentile(calm, p))}" for p in (50, 95, 99)))
    assert [percentile(waits, p) for p in (50, 95, 99)] == [4326, 10383, 21616]
    assert [percentile(calm, p) for p in (50, 95, 99)] == [4211, 7981, 9343]

    print("3. a run of 120 whose first 20 meet a cold start, with a 15 s limit")
    run = simulate(n=120, seed=4, slow_pct=4, cold=20, limit_ms=15_000)
    print("   everything:      ", summarise(run))
    print("   without warm-up: ", summarise(run, warmup=20))
    assert summarise(run)["p95"] == 10_237 and summarise(run, warmup=20)["p95"] == 8_123

    print("4. first text, by kind of prompt")
    print("   all  ", percentile([r["ttft_ms"] for r in rows if r["ttft_ms"] is not None], 50))
    for kind, line in sorted(by_group(rows, "kind", "ttft_ms").items()):
        print("  ", kind, line)
    speed = [r["tokens"] * 1000 / (r["total_ms"] - r["ttft_ms"]) for r in rows if r["outcome"] == "ok"]
    print(f"   tokens per second: p50 {percentile(speed, 50):.1f}, and the slow end is p5: {percentile(speed, 5):.1f}")

    print("5. a shorter limit")
    for limit in (30_000, 10_000):
        r = simulate(limit_ms=limit)
        ok = [x["total_ms"] for x in r if x["outcome"] == "ok"]
        s = summarise(r)
        print(f"   limit {limit // 1000} s: p95 of finished {seconds(percentile(ok, 95))}, p95 with timeouts {seconds(s['p95'])}, gave up {s['timeouts']}")

    print("6. two servers")
    a = [r["total_ms"] for r in simulate(900, seed=1, slow_pct=1) if r["outcome"] == "ok"]
    b = [r["total_ms"] for r in simulate(100, seed=2, slow_pct=30) if r["outcome"] == "ok"]
    pa, pb, both = percentile(a, 95), percentile(b, 95), percentile(a + b, 95)
    print(f"   A {len(a)}: {seconds(pa)}   B {len(b)}: {seconds(pb)}   average {seconds((pa + pb) / 2)}   true {seconds(both)}")
    assert both < (pa + pb) / 2

    print("7. fan-out and histograms")
    print(f"   10 calls, 5% slow: {chance_of_slow(10, 0.05):.1%}   69 calls, 1% slow: {chance_of_slow(69, 0.01):.1%}")
    ha, hb = to_histogram(a), to_histogram(b)
    merged = [x + y for x, y in zip(ha, hb)]
    print("   A", ha, "\n   B", hb, "\n   sum", merged, "p95 is in", bucket_of_percentile(merged, 95))
    low, high = bucket_of_percentile(merged, 95)
    assert low < both <= high

    print("8. how much p95 moves, and a frozen server")
    for n in (20, 100, 1000):
        got = [percentile([r["total_ms"] for r in simulate(n, seed=s) if r["outcome"] == "ok"], 95) for s in range(40)]
        print(f"   {n:5} requests: p95 between {seconds(min(got))} and {seconds(max(got))} in 40 runs")
    for closed in (True, False):
        w = freeze_test(closed)
        print("   waits for the reply" if closed else "   sends on schedule  ", len(w), "requests, over 1 s:", sum(x > 1000 for x in w),
              " p95", percentile(w, 95), " p99", percentile(w, 99))

    print("9. real timing, on this machine, right now")
    write, clock = make_writer(), lambda: time.perf_counter() * 1000
    real = [measure(write, clock)["ttft_ms"] for _ in range(200)]
    print(f"   first request {real[0]:.2f} ms to first text; the other 199: p50 {percentile(real[1:], 50):.3f} ms, p99 {percentile(real[1:], 99):.3f} ms")


if __name__ == "__main__":
    main()
