# Supplied for the lesson "Load testing" (12-production/load-testing).
#
# A SIMULATED model endpoint and two load generators. No model runs, nothing is sent anywhere, and the clock is
# a number. Every setting is an assumption we chose, so that you can check the results by hand:
#
#   slots        the endpoint works on 8 requests at once
#   line         24 more may wait. The next one is refused at once with a 503
#   a request    0.5 s to read the prompt, then 50 to 100 tokens at 50 a second. So 1.5 to 2.5 s, 2 s on average
#   one prompt   if the test sends the same tiny prompt every time: nothing to read, 20 tokens out, 0.4 s
#   a refusal    a simulated user who is refused waits 1 s and asks again
#
# Times are seconds. The same seed gives the same run. Standard library only.
import heapq
import math

_M = 0xFFFFFFFF
SLOTS, LINE = 8, 24
WARM_UP, END = 20, 320            # we measure from second 20 to second 320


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


class Endpoint:
    """The simulated endpoint. Requests must be sent to it in order of time."""

    def __init__(self, slots=SLOTS, line=LINE, seed=1, one_prompt=False):
        self.room, self.draw, self.one_prompt = slots + line, rng(seed), one_prompt
        self.free = [0.0] * slots         # when each slot is free again
        self.inside = []                  # finishing times of everything accepted

    def send(self, now):
        """Returns (when the work starts, when it is done, status)."""
        seconds = 0.5 + (50 + 50 * self.draw()) / 50
        if self.one_prompt:
            seconds = 0.4
        while self.inside and self.inside[0] <= now:
            heapq.heappop(self.inside)
        if len(self.inside) >= self.room:
            return now, now, 503
        start = max(now, heapq.heappop(self.free))
        heapq.heappush(self.free, start + seconds)
        heapq.heappush(self.inside, start + seconds)
        return start, start + seconds, 200


def _row(due, sent, reply):
    return {"due": due, "sent": sent, "start": reply[0], "done": reply[1], "status": reply[2]}


def closed_test(users, seed=1, **endpoint):
    """`users` simulated users. Each sends, waits for the answer, and sends again at once."""
    server, log = Endpoint(seed=seed, **endpoint), []
    turns = [(0.0, u) for u in range(users)]
    while turns:
        now, user = heapq.heappop(turns)
        if now >= END:
            continue
        row = _row(now, now, server.send(now))
        log.append(row)
        heapq.heappush(turns, (row["done"] if row["status"] == 200 else now + 1, user))
    return log


def play(due_times, connections=None, seed=1, **endpoint):
    """Send one request at each due time, whether or not earlier ones were answered.
    With `connections`, the load generator itself has only that many, and a request may leave late."""
    server, log = Endpoint(seed=seed, **endpoint), []
    free = [0.0] * connections if connections else None
    for due in due_times:
        sent = max(due, heapq.heappop(free)) if free else due
        row = _row(due, sent, server.send(sent))
        log.append(row)
        if free is not None:
            heapq.heappush(free, row["done"])
    return log


# ---------- working versions of what the lesson builds ----------

def percentile(values, p):
    """The smallest value that at least p in 100 of the values do not exceed. None for an empty list."""
    ordered = sorted(values)
    return ordered[max(1, math.ceil(p * len(ordered) / 100)) - 1] if ordered else None


def measure(log, start=WARM_UP, end=END):
    """One test level as four numbers, from the requests that ended inside the window."""
    rows = [r for r in log if start <= r["done"] < end]
    waits = [r["done"] - r["due"] for r in rows if r["status"] == 200]
    return {"per_second": len(waits) / (end - start),
            "p95": percentile(waits, 95),
            "mean": sum(waits) / len(waits) if waits else None,
            "errors": 1 - len(waits) / len(rows) if rows else 0}


def knee(rows):
    """The last level at which more users still paid. None when the ramp never got there."""
    for a, b in zip(rows, rows[1:]):
        more_users = b["users"] / a["users"] - 1
        more_answers = b["per_second"] / a["per_second"] - 1
        if more_answers < more_users / 2:
            return a["users"]
    return None


def arrivals(rate, draw, end=END):
    """Due times at `rate` a second on average, with random gaps."""
    times, now = [], 0.0
    while True:
        now += -math.log(1 - draw()) / rate
        if now >= end:
            return times
        times.append(now)


def open_test(rate, seed=1, **settings):
    """Requests arrive at `rate` a second, whatever the endpoint does."""
    return play(arrivals(rate, rng(1000 + seed)), seed=seed, **settings)


def capacity(rows, target, max_errors=0.01):
    """The highest rate that met both limits before the first rate that did not."""
    best = None
    for row in rows:
        if row["p95"] is None or row["p95"] > target or row["errors"] > max_errors:
            break
        best = row["rate"]
    return best
