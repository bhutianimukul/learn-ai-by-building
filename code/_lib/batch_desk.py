# Supplied for the lesson "Save 3: batching" (12-production/batching-for-cost).
#
# A SIMULATED batch service. No model runs and nothing is sent. The replies are stand-ins: "summary of call-0007".
# The rules of the service follow Anthropic's docs, read on 2026-12-26:
#
#   results     nothing can be read before the WHOLE batch has ended. It ends when every request is finished, or
#               after 24 hours, or soon after you cancel it (here: at once)
#   order       results come back in the order in which they were finished, not in the order you sent
#   outcomes    succeeded, errored, canceled, expired. Only succeeded is billed, at half price
#
# How long a request takes is INVENTED, in three kinds of night:
#   quiet       a few minutes each
#   busy        about 20 minutes, and 1 request in 100 is held back for up to 18 hours
#   jammed      anything from 0 to 40 hours
#   In every night 1 request in 200 fails on the vendor's side, and 3 of our 2,000 calls have an empty text.
#
# Times are minutes. Standard library only.
import math

DAY = 1440                                  # a batch expires after 24 hours
CALLS = 2000                                # call transcripts to summarise in one night
EMPTY = (404, 911, 1500)                    # these calls have no text, so the request is invalid
LIVE_PER_MINUTE = 100                       # how fast our rate limit lets us do the same work live
IN, OUT = 9000, 400                         # tokens of one call and of its summary
PRICE = (2.00, 10.00)                       # Claude Sonnet 5.6, dollars per million tokens, 2026-12-26
LIVE_COST = (IN * PRICE[0] + OUT * PRICE[1]) / 1e6           # one summary at full price: $0.022

# One day of an invented support product. wait_hours: how long the answer may take before somebody misses it.
# Prices: Claude Sonnet 5.6, Haiku 5.5 and Opus 5.6, dollars per million tokens, 2026-12-26.
JOBS = [
    {"name": "chat replies", "requests": 20000, "in": 4000, "out": 300, "price": (2.00, 10.00), "wait_hours": 0},
    {"name": "drafts for agents", "requests": 8000, "in": 3000, "out": 250, "price": (2.00, 10.00), "wait_hours": 0.3},
    {"name": "tags on tickets", "requests": 60000, "in": 900, "out": 40, "price": (0.10, 0.50), "wait_hours": 10},
    {"name": "call summaries", "requests": 2000, "in": 9000, "out": 400, "price": (2.00, 10.00), "wait_hours": 10},
    {"name": "judging answers", "requests": 5000, "in": 5000, "out": 200, "price": (4.00, 20.00), "wait_hours": 48},
]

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


def minutes_taken(kind, u, v):
    """How long the service needs for one request. u and v are random numbers from 0 to 1."""
    if kind == "quiet":
        return 3 - 4 * math.log(1 - u)
    if kind == "busy":
        return 1080 * u if v < 0.01 else 10 - 12 * math.log(1 - u)
    return 2400 * u                         # jammed


def call_requests(n=CALLS):
    """The requests of one night, in the shape of Anthropic's Message Batches API."""
    return [{"custom_id": f"call-{i:04}",
             "params": {"model": "claude-sonnet-5-6", "max_tokens": 1000,
                        "messages": [{"role": "user", "content": "" if i in EMPTY else f"Summarise call-{i:04}: ..."}]}}
            for i in range(n)]


def _error(kind, message):
    return {"type": "errored", "error": {"type": "error", "error": {"type": kind, "message": message}}}


class Service:
    """A pretend vendor. `now` is always passed in, so no clock and no waiting."""

    def __init__(self, kind="quiet", seed=0):
        self.kind, self.seed, self.batches = kind, seed, {}

    def submit(self, requests, now=0):
        draw, rows = rng(self.seed * 1009 + len(self.batches)), []
        for r in requests:
            u, v, w = draw(), draw(), draw()
            rows.append((now + minutes_taken(self.kind, u, v), w < 0.005, r))
        name = f"batch-{len(self.batches) + 1}"
        self.batches[name] = {"rows": rows, "at": now, "stop": now + DAY}
        return name

    def _end(self, name):
        b = self.batches[name]
        return min(b["stop"], max(row[0] for row in b["rows"]))

    def ended(self, name, now):
        return now >= self._end(name)

    def cancel(self, name, now):
        self.batches[name]["stop"] = min(self.batches[name]["stop"], now)

    def results(self, name, now):
        """One line per request, in the order in which they were finished."""
        if not self.ended(name, now):
            raise RuntimeError("no results yet: the batch has not ended")
        b, lines = self.batches[name], []
        for finish, failed, r in sorted(b["rows"], key=lambda row: row[0]):
            text = r["params"]["messages"][0]["content"]
            if finish > b["stop"]:
                result = {"type": "expired" if b["stop"] == b["at"] + DAY else "canceled"}
            elif not text:
                result = _error("invalid_request_error", "messages: text must not be empty")
            elif failed:
                result = _error("api_error", "Internal server error")
            else:
                result = {"type": "succeeded", "message": {"content": [{"type": "text", "text": f"summary of {r['custom_id']}"}]}}
            lines.append({"custom_id": r["custom_id"], "result": result})
        return lines


# ---------- working versions of what the lesson builds ----------

def cost(job):
    """One day of a job at full price, in dollars."""
    return job["requests"] * (job["in"] * job["price"][0] + job["out"] * job["price"][1]) / 1e6


def make_batches(sizes, max_requests, max_bytes):
    """Cut a list of request sizes into batches, in order. Returns the number of requests in each."""
    batches, count, total = [], 0, 0
    for size in sizes:
        if count and (count == max_requests or total + size > max_bytes):
            batches.append(count)
            count, total = 0, 0
        count, total = count + 1, total + size
    return batches + [count] if count else batches


def sort_out(requests, lines):
    """done: {id: text}. again: ids worth sending once more. fix: ids that will fail every time."""
    by_id = {line["custom_id"]: line["result"] for line in lines}
    done, again, fix = {}, [], []
    for r in requests:
        name = r["custom_id"]
        result = by_id.get(name, {"type": "missing"})
        if result["type"] == "succeeded":
            done[name] = result["message"]["content"][0]["text"]
        elif result["type"] == "errored" and result["error"]["error"]["type"] == "invalid_request_error":
            fix.append(name)
        else:
            again.append(name)
    return done, again, fix


def night(kind, seed, hours=10, switch=True, requests=None):
    """Submit at minute 0, results needed after `hours`. With switch=True the batch is cancelled at the last
    moment at which everything can still be done live. Looks every 10 minutes."""
    requests = requests or call_requests()
    service, needed = Service(kind, seed), round(hours * 60)
    last_moment = needed - math.ceil(len(requests) / LIVE_PER_MINUTE) - 10
    name, now, cancelled = service.submit(requests), 0, False
    while not service.ended(name, now):
        if switch and now >= last_moment:
            service.cancel(name, now)
            cancelled = True
        else:
            now += 10
    done, again, fix = sort_out(requests, service.results(name, now))
    empty = {r["custom_id"] for r in requests if not r["params"]["messages"][0]["content"]}
    fix = sorted(empty)                                               # a cancelled empty call fails live, and is not billed
    again = [i for i in again if i not in empty]
    finished = now + math.ceil(len(again) / LIVE_PER_MINUTE)          # the rest, live and at full price
    in_time = 0 if now > needed else len(done) + (len(again) if finished <= needed else 0)
    return {"collected": now, "cancelled": cancelled, "batch": len(done), "live": len(again), "fix": len(fix),
            "finished": finished, "in_time": in_time, "cost": len(done) * LIVE_COST / 2 + len(again) * LIVE_COST}
