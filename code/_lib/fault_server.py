# Supplied for the lesson "Errors, timeouts and retries" (8-building/errors-and-retries).
#
# EVERYTHING HERE IS SIMULATED. There is no network, no model and no vendor in this file.
#
#   1. Clock and Rng: a virtual clock and a seeded random number generator, so that a
#      run takes no real time and gives the same numbers every time, on every machine.
#   2. FakeServer: a pretend model API that fails on purpose. Its status codes, error
#      types and header names are the ones Anthropic documents. Its speeds, its prices
#      and its rule for what a request costs are OURS, chosen to be easy to check by hand.
#   3. storm(): many clients that fail together and retry, against a server with a fixed
#      capacity. It is a toy model of a retry storm, not a model of any real service.
#   4. Working versions of the four functions the lesson builds, so that a later cell
#      never depends on an earlier one being finished.
#
# Standard library only.
import heapq

# ---------- 1. a virtual clock and a seeded random number generator ----------


class Clock:
    """Time that only moves when the code says so. `sleep` costs no real time."""

    def __init__(self):
        self.now = 0.0

    def sleep(self, seconds):
        assert seconds >= 0, f"cannot sleep for {seconds} seconds"
        self.now += seconds


def _imul(a, b):
    return (a * b) & 0xFFFFFFFF


class Rng:
    """mulberry32: a tiny public-domain generator. The same seed gives the same numbers
    in Python and in JavaScript, which is why the widget on the page can match this file."""

    def __init__(self, seed=1):
        self.a = seed & 0xFFFFFFFF

    def random(self):
        """A number from 0 (included) to 1 (not included)."""
        self.a = (self.a + 0x6D2B79F5) & 0xFFFFFFFF
        t = self.a
        t = _imul(t ^ (t >> 15), t | 1)
        t ^= (t + _imul(t ^ (t >> 7), t | 61)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    def uniform(self, low, high):
        return low + (high - low) * self.random()


# ---------- 2. a simulated model API that fails on purpose ----------

GOOD_TEXT = "Summary: the export button does nothing in Safari since Tuesday's release."
WRONG_TEXT = "Summary: the export button does nothing in Chrome since Tuesday's release."

# Each fault: (HTTP status, error type, error code, extra headers).
# Status codes, types, the code and the header names: Anthropic's errors and rate-limits pages.
_ERRORS = {
    "overloaded":   (529, "overloaded_error", None, {}),
    "rate_limit":   (429, "rate_limit_error", None, {"retry-after": "2"}),
    "spend_cap":    (429, "rate_limit_error", "enforced_spend_limit_reached", {}),
    "server_error": (500, "api_error", None, {}),
    "no_retry":     (500, "api_error", None, {"x-should-retry": "false"}),
    "bad_request":  (400, "invalid_request_error", None, {}),
    "bad_key":      (401, "authentication_error", None, {}),
}
FAULTS = sorted(_ERRORS) + ["ok", "drop", "refusal", "cut", "wrong", "stream_error"]


class FakeServer:
    """A SIMULATED model API. Nothing leaves your machine.

    faults    what the next requests do, in order, e.g. ["overloaded", ("rate_limit", 3), "ok"].
              When the list runs out, `rates` decides, and without rates every request is "ok".
    rates     e.g. {"overloaded": 0.2, "rate_limit": 0.1}: the chance of each fault, drawn
              with the seeded generator. This is the fault injection.
    speed     tokens the pretend model writes per second. Ours, not a measurement.

    A request is a dict: {"input_tokens": 400, "reply_tokens": 200, "max_tokens": 1024}.
    `reply_tokens` is how long the pretend model's answer will be. A real request cannot
    say that, of course. It is the knob that lets you make a slow reply.

    What a request costs, in this simulation:
      - an error response (4xx, 5xx) or a dropped connection: nothing was written, nothing is billed
      - any 200: the input tokens and every output token written
      - a request the client gave up on (a timeout): the server does not notice. It writes
        the whole reply and bills for it. That is the worst case, chosen on purpose.
        (Anthropic's billing help page says such a request "is still charged" when it was on
        track to succeed. It does not say for how many tokens. The full reply is our assumption.)
    """

    def __init__(self, clock, faults=(), rates=None, seed=1, speed=50):
        self.clock, self.speed = clock, speed
        self.faults = list(faults)
        self.rates = dict(rates or {})
        self.rng = Rng(seed)
        self.log = []

    # -- what the lesson reads --
    @property
    def requests(self):
        return len(self.log)

    def billed(self):
        """Tokens billed so far, as (input, output)."""
        return (sum(r["billed_in"] for r in self.log), sum(r["billed_out"] for r in self.log))

    def _next_fault(self):
        if self.faults:
            return self.faults.pop(0)
        roll, edge = self.rng.random(), 0.0
        for name in sorted(self.rates):
            edge += self.rates[name]
            if roll < edge:
                return name
        return "ok"

    def send(self, request, timeout=600.0):
        """One attempt. Returns a dict, always. `status` is None when no response arrived
        (a timeout or a dropped connection). A real SDK raises an exception for those and
        for every error status. A dict keeps the lesson's code short."""
        timeout = max(0.0, timeout)                            # a deadline that has passed leaves no time at all
        fault = self._next_fault()
        fault, arg = fault if isinstance(fault, tuple) else (fault, None)
        assert fault in FAULTS, f"unknown fault {fault!r}; use one of {FAULTS}"
        n = len(self.log) + 1
        row = {"n": n, "at": self.clock.now, "fault": fault, "status": None,
               "billed_in": 0, "billed_out": 0, "client_gone": False}
        self.log.append(row)
        headers = {"request-id": f"req_sim_{n:04d}"}

        if fault in _ERRORS:                                   # an error response: fast, and free
            status, kind, code, extra = _ERRORS[fault]
            headers.update(extra)
            if fault == "rate_limit" and arg is not None:
                headers["retry-after"] = str(arg)
            row["status"] = status
            return {"status": status, "type": kind, "code": code, "headers": headers,
                    "stop_reason": None, "text": "", "usage": None}
        if fault == "drop":                                    # the connection died before any response
            return {"status": None, "type": "connection_error", "code": None, "headers": {},
                    "stop_reason": None, "text": "", "usage": None}

        # From here on the server accepted the request and the pretend model writes.
        want = int(request.get("reply_tokens", 200))
        cap = int(request.get("max_tokens", 1024))
        if fault == "refusal":
            written, stop, text = 0, "refusal", ""
        elif fault == "cut" or want > cap:
            written, stop, text = min(want, cap), "max_tokens", GOOD_TEXT[: len(GOOD_TEXT) // 2]
        elif fault == "stream_error":
            written, stop, text = want // 2, None, GOOD_TEXT[: len(GOOD_TEXT) // 2]
        else:
            written, stop, text = want, "end_turn", (WRONG_TEXT if fault == "wrong" else GOOD_TEXT)
        took = written / self.speed
        row["billed_in"], row["billed_out"] = int(request.get("input_tokens", 0)), written

        if took > timeout:                                     # the client hangs up first
            self.clock.sleep(timeout)
            row["client_gone"] = True
            return {"status": None, "type": "timeout", "code": None, "headers": {},
                    "stop_reason": None, "text": "", "usage": None}
        self.clock.sleep(took)
        row["status"] = 200
        usage = {"input_tokens": row["billed_in"], "output_tokens": written}
        if fault == "stream_error":                            # a 200, then an error event in the stream
            return {"status": 200, "type": "message", "code": None, "headers": headers,
                    "stop_reason": None, "text": text, "usage": usage,
                    "stream_error": "overloaded_error"}
        return {"status": 200, "type": "message", "code": None, "headers": headers,
                "stop_reason": stop, "text": text, "usage": usage}


def ledger(server):
    """One line per request the simulated server saw."""
    lines = ["  #   at (s)  what happened      status  billed in+out"]
    for r in server.log:
        status = "none" if r["status"] is None else str(r["status"])
        note = "  (client had hung up)" if r["client_gone"] else ""
        lines.append(f"  {r['n']:<3} {r['at']:>6.1f}  {r['fault']:<17} {status:<6}  "
                     f"{r['billed_in']}+{r['billed_out']}{note}")
    return "\n".join(lines)


# ---------- 3. many clients retrying together ----------

JITTERS = ["none", "full", "equal", "sdk", "decorrelated"]


def delay(jitter, failures, rng, base=1.0, cap=8.0, previous=None):
    """Seconds to wait after `failures` failed attempts in a row.
    none          min(cap, base * 2 ** (failures - 1))                   everyone waits the same
    full          a random time from 0 to that                           AWS: "Full Jitter"
    equal         half of it, plus a random time up to the other half    AWS: "Equal Jitter"
    sdk           that, times a random factor from 0.75 to 1             the vendors' Python SDKs
    decorrelated  random from base to 3 times the previous wait, capped  AWS: "Decorrelated Jitter"
    """
    expo = min(cap, base * 2 ** (failures - 1))
    if jitter == "none":
        return expo
    if jitter == "full":
        return rng.uniform(0, expo)
    if jitter == "equal":
        return expo / 2 + rng.uniform(0, expo / 2)
    if jitter == "sdk":
        return expo * (1 - 0.25 * rng.random())
    if jitter == "decorrelated":
        return min(cap, rng.uniform(base, (previous or base) * 3))
    raise ValueError(f"unknown jitter {jitter!r}; use one of {JITTERS}")


def storm(clients=100, per_second=20, max_attempts=3, jitter="none", base=1.0, cap=8.0,
          seed=1, outage_s=0.0, wait=None):
    """SIMULATED. `clients` clients all send one request at time 0. The server lets
    `per_second` requests through each second (a token bucket that starts full and holds
    at most one second's worth) and answers every other request with 529 at once. During
    the first `outage_s` seconds it lets nothing through. A refused client waits and tries
    again, up to `max_attempts` attempts in all.

    `wait` may be your own function (failures, rng, previous) -> seconds, where `previous` is
    that client's last wait, or None before its first. It replaces `jitter`.

    Returns a dict: sent (requests in all), ok, gave_up, done_at (time of the last success),
    retry_peak (most retries inside one tenth of a second) and events, a list of
    (time, client, attempt, accepted) in the order they happened.
    """
    rng = Rng(seed)
    rate, burst = float(per_second), float(per_second)
    tokens, last = burst, 0.0
    queue = [(0.0, c, 1) for c in range(clients)]
    heapq.heapify(queue)
    previous = {}
    events, ok, gave_up, done_at = [], 0, 0, None
    while queue:
        t, c, attempt = heapq.heappop(queue)
        tokens, last = min(burst, tokens + (t - last) * rate), t
        accepted = t >= outage_s and tokens >= 1.0
        events.append((t, c, attempt, accepted))
        if accepted:
            tokens -= 1.0
            ok, done_at = ok + 1, t
        elif attempt >= max_attempts:
            gave_up += 1
        else:
            if wait is not None:
                pause = wait(attempt, rng, previous.get(c))
            else:
                pause = delay(jitter, attempt, rng, base, cap, previous.get(c))
            previous[c] = pause
            heapq.heappush(queue, (t + pause, c, attempt + 1))
    return {"sent": len(events), "ok": ok, "gave_up": gave_up, "done_at": done_at,
            "retry_peak": max(per_tenth(events, retries_only=True).values(), default=0),
            "events": events}


def per_tenth(events, retries_only=False):
    """How many requests fell in each tenth of a second: {tenth: count}. Tenth 12 is 1.2 s to 1.3 s."""
    counts = {}
    for t, _client, attempt, _accepted in events:
        if retries_only and attempt == 1:
            continue
        tenth = int(round(t * 1000)) // 100
        counts[tenth] = counts.get(tenth, 0) + 1
    return counts


def picture(events, seconds=4, width=60):
    """A text histogram: one row per tenth of a second, one # per request (scaled to fit)."""
    counts = per_tenth(events)
    top = max(counts.values(), default=1)
    rows = []
    for tenth in range(seconds * 10):
        n = counts.get(tenth, 0)
        bar = "#" * (0 if n == 0 else max(1, round(n * width / top)))
        rows.append(f"{tenth / 10:>4.1f}s {n:>4} {bar}")
    return "\n".join(rows)


# ---------- 4. working versions of what the lesson builds ----------

FINISHED = ("end_turn", "tool_use")


def classify(outcome):
    """One of: "use", "retry", "stop", "handle"."""
    hint = outcome["headers"].get("x-should-retry")
    if hint == "false":
        return "stop"
    if hint == "true":
        return "retry"
    status = outcome["status"]
    if status is None:                                         # a timeout or a dropped connection
        return "retry"
    if status == 200:
        if outcome.get("stream_error") or outcome["stop_reason"] not in FINISHED:
            return "handle"
        return "use"
    if status == 429 and outcome["code"] == "enforced_spend_limit_reached":
        return "stop"
    if status in (408, 409, 429) or status >= 500:
        return "retry"
    return "stop"


def wait_before(outcome, failures, rng, base=1.0, cap=8.0):
    """Seconds to wait before the next attempt."""
    told = outcome["headers"].get("retry-after")
    if told is not None:
        return float(told)
    return rng.uniform(0, min(cap, base * 2 ** (failures - 1)))


def call_with_retries(server, request, clock, rng, max_attempts=3, deadline_s=30.0, timeout_s=60.0):
    """Send until the answer is not "retry", or the attempts or the time run out."""
    start, failures = clock.now, 0
    while True:
        left = deadline_s - (clock.now - start)
        outcome = server.send(request, timeout=min(timeout_s, left))
        verdict = classify(outcome)
        if verdict != "retry":
            return {"verdict": verdict, "outcome": outcome, "attempts": failures + 1}
        failures += 1
        if failures >= max_attempts:
            return {"verdict": "gave_up", "why": "attempts", "outcome": outcome, "attempts": failures}
        pause = wait_before(outcome, failures, rng)
        if (clock.now - start) + pause >= deadline_s:
            return {"verdict": "gave_up", "why": "deadline", "outcome": outcome, "attempts": failures}
        clock.sleep(pause)


def key_for(job):
    """The same for a redelivery of the same job, different for any other job."""
    return ("summary", job["ticket"], job["prompt_version"])
