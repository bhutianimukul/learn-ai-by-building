# Supplied for the lesson "Measuring latency" (12-production/measuring-latency).
#
# A SIMULATION of a model API's response times. No model runs here and no vendor was timed.
# Every number below is an assumption we chose, so that the shape is easy to see:
#
#   network          40 to 80 ms
#   waiting in line  150 ms on average; `slow_pct` in 100 requests meet a busy moment, 4 to 20 s more
#   reading          10 prompt tokens a millisecond. 90 in 100 prompts are short (300 to 700 tokens),
#                    10 in 100 are long (15,000 to 25,000 tokens)
#   writing          50 to 400 tokens, at 40 to 80 tokens a second, one speed per request
#   cold start       the first `cold` requests of a run wait 4 s more
#   errors           `error_pct` in 100 requests are refused at once
#   time limit       the client gives up at `limit_ms`
#
# Times are whole milliseconds. The same seed gives the same requests, and each request uses the
# same random draws whatever the settings are, so a changed setting is the only thing that changes.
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


def simulate(n=1000, seed=7, slow_pct=6, cold=0, limit_ms=60_000, error_pct=2, long_pct=10):
    """n requests, in the order they were sent, as the client saw them."""
    draw, out = rng(seed), []
    for i in range(n):
        u = [draw() for _ in range(9)]
        long = u[0] * 100 < long_pct
        prompt = int(15_000 + 10_000 * u[1]) if long else int(300 + 400 * u[1])
        network = 40 + int(40 * u[2])
        line = int(-150 * math.log(1 - u[3]))
        if u[4] * 100 < slow_pct:
            line += 4_000 + int(16_000 * u[5])
        cold_ms = 4_000 if i < cold else 0
        tokens = 50 + int(351 * u[6])
        first = network + line + cold_ms + prompt // 10
        end = first + int(tokens * 1000 / (40 + 40 * u[7]))
        row = {"i": i, "kind": "long" if long else "short", "outcome": "ok",
               "ttft_ms": first, "total_ms": end, "tokens": tokens}
        if u[8] * 100 < error_pct:
            row.update(outcome="error", ttft_ms=None, total_ms=network, tokens=0)
        elif end > limit_ms:
            row.update(outcome="timeout", ttft_ms=first if first < limit_ms else None, total_ms=limit_ms, tokens=0)
        out.append(row)
    return out


# ---------- one request as a stream, with a clock you can stand still ----------

class FakeClock:
    """Call it for the time in milliseconds. It moves only when a simulated stream waits."""

    def __init__(self, start=5_000):
        self.ms = start

    def __call__(self):
        return self.ms


def fake_stream(clock, plan):
    """Returns a function that opens a stream. `plan` is a list of (wait_ms, event); an event that is
    an exception is raised instead of delivered."""
    def open_stream():
        for wait, event in plan:
            clock.ms += wait
            if isinstance(event, Exception):
                raise event
            yield event
    return open_stream


GOOD_PLAN = [(300, {"type": "start"}), (500, {"type": "text", "tokens": 1})] + [(100, {"type": "text", "tokens": 5})] * 4 + [
    (100, {"type": "end"})]
CUT_PLAN = [(300, {"type": "start"}), (500, {"type": "text", "tokens": 1}), (29_200, TimeoutError("gave up after 30 s"))]
REFUSED_PLAN = [(60, ConnectionError("503"))]


# ---------- working versions of what the lesson builds ----------

def percentile(values, p):
    """Nearest rank: the smallest value that at least p in 100 of the values do not exceed."""
    ordered = sorted(values)
    rank = max(1, math.ceil(p * len(ordered) / 100))
    return ordered[rank - 1]


def mean(values):
    return sum(values) / len(values)


def seconds(ms):
    return f"{ms / 1000:.2f} s"
