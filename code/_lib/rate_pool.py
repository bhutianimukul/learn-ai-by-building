# Supplied for the lesson "Rate limits and timeouts" (12-production/rate-limits-and-timeouts).
#
# A SIMULATION. No model runs, no request is sent, and time is a virtual clock: a number that we move.
# The limits, the sizes and the speeds are ours, chosen so that you can check them by hand:
#
#   the provider's limit   60 requests a minute and 60,000 tokens a minute, for the whole organisation
#   its two buckets        hold 10 seconds of that: 10 requests and 10,000 tokens
#   a small job            500 tokens
#   a big job              4,000 tokens
#   a reply                takes 2 seconds, whatever the size of the job
#   a refusal (429)        comes back at once, with a retry-after in whole seconds
#   after a refusal        the worker waits retry-after plus a random part of a second, and gives a job up after 3 tries
#
# Standard library only.
import math

REQUESTS_PER_MINUTE, TOKENS_PER_MINUTE = 60, 60_000
BUCKET_SECONDS = 10
SMALL, BIG = 500, 4_000
REPLY_S = 2
ATTEMPTS = 3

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


# ---------- the limiter the lesson builds ----------

class Bucket:
    """Holds up to `size`. Refills all the time at `rate` a second."""

    def __init__(self, rate, size):
        self.rate, self.size = rate, size
        self.level, self.at = size, 0.0            # it starts full

    def refill(self, now):
        self.level = min(self.size, self.level + self.rate * (now - self.at))
        self.at = now

    def wait(self, amount):
        """Seconds until `amount` is there. 0 means now."""
        return max(0.0, (amount - self.level) / self.rate)

    def take(self, amount):
        self.level -= amount


class Limiter:
    """Two buckets and one line. A request leaves when BOTH buckets can pay for it."""

    def __init__(self, share=1):
        self.requests = Bucket(REQUESTS_PER_MINUTE / 60 / share, REQUESTS_PER_MINUTE / 60 * BUCKET_SECONDS / share)
        self.tokens = Bucket(TOKENS_PER_MINUTE / 60 / share, TOKENS_PER_MINUTE / 60 * BUCKET_SECONDS / share)
        self.last = 0.0                            # when the previous request leaves

    def fits(self, tokens):
        """False when the buckets can never hold enough for this request, however long it waits."""
        return self.requests.size >= 1 - 1e-9 and self.tokens.size >= tokens - 1e-9

    def send_at(self, tokens, now):
        t = max(now, self.last)                    # nobody overtakes the request in front
        self.requests.refill(t)
        self.tokens.refill(t)
        t += max(self.requests.wait(1), self.tokens.wait(tokens))
        self.requests.refill(t)
        self.tokens.refill(t)
        self.requests.take(1)
        self.tokens.take(tokens)
        self.last = t
        return t


# ---------- the provider ----------

class Provider:
    """Keeps the same two buckets, and refuses instead of waiting. Every worker shares them."""

    def __init__(self):
        self.requests = Bucket(REQUESTS_PER_MINUTE / 60, REQUESTS_PER_MINUTE / 60 * BUCKET_SECONDS)
        self.tokens = Bucket(TOKENS_PER_MINUTE / 60, TOKENS_PER_MINUTE / 60 * BUCKET_SECONDS)

    def send(self, tokens, now):
        self.requests.refill(now)
        self.tokens.refill(now)
        before = (self.requests.level, self.tokens.level)
        waits = (self.requests.wait(1), self.tokens.wait(tokens))
        if max(waits) > 1e-6:                      # a hair of tolerance for floating point
            meter = "tokens" if waits[1] >= waits[0] else "requests"
            return {"status": 429, "retry_after": max(1, math.ceil(max(waits) - 1e-6)), "meter": meter, "before": before}
        self.requests.take(1)
        self.tokens.take(tokens)
        return {"status": 200, "retry_after": None, "meter": None, "before": before}


def make_jobs(n=60, big_every=5):
    """n jobs. Every `big_every`-th one is big. 0 means none are."""
    return [BIG if big_every and i % big_every == big_every - 1 else SMALL for i in range(n)]


def run_pool(workers=10, mode="none", big_every=5, n=60, seed=1):
    """A pool of workers empties one list of jobs. `mode` is where the limiter lives:

    none    no limiter: send at once, and obey retry-after
    each    every worker has its own limiter, set to the whole limit
    split   every worker has its own limiter, set to its share of the limit
    shared  all workers ask one limiter
    """
    provider, draw = Provider(), rng(seed)
    jobs = make_jobs(n, big_every)
    if mode == "shared":
        limiters = [Limiter()] * workers           # the same object, many times
    else:
        limiters = [Limiter(workers if mode == "split" else 1) for _ in range(workers)]
    log, done, gave_up, never, next_job, seq = [], [], [], [], 0, workers
    events = [(0.0, w, w, "ask", None, 0) for w in range(workers)]      # time, tie-break, worker, what, job, attempt
    while events:
        event = min(events)
        events.remove(event)
        now, _, w, what, job, attempt = event
        if what == "ask":
            if job is None:
                if next_job == n:
                    continue                       # no work left: this worker stops
                job, attempt, next_job = next_job, 1, next_job + 1
            if mode == "none":
                t = now
            elif not limiters[w].fits(jobs[job]):
                never.append(job)
                events.append((now, seq, w, "ask", None, 0))
                seq += 1
                continue
            else:
                t = limiters[w].send_at(jobs[job], now)
            events.append((t, seq, w, "send", job, attempt))
        else:
            reply = provider.send(jobs[job], now)
            log.append({"t": now, "worker": w, "job": job, "tokens": jobs[job], "attempt": attempt, **reply})
            if reply["status"] == 200:
                done.append(now + REPLY_S)
                events.append((now + REPLY_S, seq, w, "ask", None, 0))
            elif attempt == ATTEMPTS:
                gave_up.append(job)
                events.append((now, seq, w, "ask", None, 0))
            else:
                events.append((now + reply["retry_after"] + draw(), seq, w, "ask", job, attempt + 1))
        seq += 1
    return {"jobs": n, "done": len(done), "gave_up": len(gave_up), "never": len(never), "sent": len(log),
            "refused": sum(r["status"] == 429 for r in log), "seconds": max(done, default=0.0), "log": log}


# ---------- a chain of calls with a virtual clock ----------

class Clock:
    """Virtual time, in seconds. It moves only when something sleeps."""

    def __init__(self):
        self.now = 0.0

    def sleep(self, seconds):
        self.now += seconds


# One question to an assistant: three calls, one after the other. `usual` is how long the call normally takes,
# `limit` is the most we ever let it take.
CHAIN = [
    {"name": "search", "usual": 1, "limit": 20},
    {"name": "rerank", "usual": 1, "limit": 20},
    {"name": "write", "usual": 6, "limit": 20},
]


def questions(n=100, slow_pct=20, seed=2):
    """How long each call really takes for n questions. In `slow_pct` of 100 the search is stuck for 8 seconds."""
    draw = rng(seed)
    return [{"search": 8 if draw() * 100 < slow_pct else 1, "rerank": 1, "write": 6} for _ in range(n)]


# ---------- calls that fail, for the retry budget ----------

def failing(n, fail_pct, seed=5):
    """A function that says whether the next attempt fails, in `fail_pct` of 100 attempts."""
    draw = rng(seed)
    return lambda: draw() * 100 < fail_pct


def traffic(fail_pct, budget=None, calls=1_000, attempts=3):
    """1,000 calls, each tried up to 3 times. Returns (requests that reached the provider, calls that got an answer)."""
    fails, sent, answered = failing(calls, fail_pct), 0, 0
    for _ in range(calls):
        if budget:
            budget.new_call()
        for attempt in range(attempts):
            if attempt and budget and not budget.may_retry():
                break
            sent += 1
            if not fails():
                answered += 1
                break
    return sent, answered


# ---------- a limit on output tokens, where the true size is known only afterwards ----------

def last_leaves(settle, n=40, reserved=2_000, used=500):
    """n requests ask at 0 s. Each reserves its cap. `settle` runs when its reply ends, REPLY_S later.
    Returns the time at which the last request leaves."""
    bucket, now, open_ones = Bucket(1_000, 10_000), 0.0, []
    for _ in range(n):
        while True:
            next_reply = open_ones[0] if open_ones else float("inf")
            leaves = now + bucket.wait(reserved)
            if next_reply > leaves:
                break
            bucket.refill(next_reply)
            now = next_reply
            open_ones.pop(0)
            settle(bucket, reserved, used)
        bucket.refill(leaves)
        bucket.take(reserved)
        now = leaves
        open_ones.append(now + REPLY_S)
    return now
