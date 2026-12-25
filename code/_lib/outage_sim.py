# Supplied for the lesson "Fallbacks and outages" (12-production/fallbacks-and-outages).
#
# A SIMULATION. No model runs, no request is sent, and time is a virtual clock: a number that we move.
# "main" and "backup" are not any vendor's models. Everything about them is ours:
#
#   traffic              one question every second
#   main, when up        answers in 2 seconds
#   backup, when up      answers in 4 seconds
#   a provider can be    up, or it "refuses" (an error after 1 second), or it "hangs" (nothing comes until our timeout),
#                        or it is "flaky" (1 request in 4 is refused, the others are answered)
#   our timeout          20 seconds
#   the backup's limit   none, unless a run sets one. A request over it gets a 429 at once
#
# The replies in REPLIES were written by us, to stand in for two models with different habits.
# Standard library only.

ANSWER_S = {"main": 2, "backup": 4}
REFUSAL_S = 1
TIMEOUT_S = 20
FLAKY_PCT = 25
LONGEST = 600                                      # questions at most in one run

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


# ---------- the breaker the lesson builds ----------

class Breaker:
    """Counts how the last calls to one provider ended, and stops calling it when too many failed."""

    def __init__(self, window=30, least=10, share=50, cooldown=30):
        self.window, self.least, self.share, self.cooldown = window, least, share, cooldown
        self.state, self.recent, self.opened_at = "closed", [], None

    def allow(self, now):
        """May this call go to the provider?"""
        if self.state == "closed":
            return True
        if self.state == "open" and now - self.opened_at >= self.cooldown:
            self.state = "half-open"               # this call is the probe
            return True
        return False                               # open, or half-open with the probe still out

    def record(self, ok, now):
        """A call to the provider ended."""
        if self.state == "open":
            return                                 # a call from before the breaker opened. It tells us nothing new
        if self.state == "half-open":
            self.state = "closed" if ok else "open"
            self.recent, self.opened_at = [], now
            return
        self.recent = [(t, good) for t, good in self.recent if t > now - self.window] + [(now, ok)]
        failed = sum(not good for _, good in self.recent)
        if len(self.recent) >= self.least and failed * 100 >= self.share * len(self.recent):
            self.state, self.opened_at = "open", now


class NoBreaker:
    """Always says yes. The chain without a breaker."""
    state = "closed"

    def allow(self, now):
        return True

    def record(self, ok, now):
        pass


# ---------- a run ----------

def mode_at(switches, now):
    """The provider's mode at a moment. `switches` is a list of (time, mode), in order of time. It starts up."""
    mode = "up"
    for t, new in switches:
        if t <= now:
            mode = new
    return mode


def run_outage(main=(), backup=(), until=300, make_breaker=Breaker, backup_per_minute=None, chain=("main", "backup"), seed=4):
    """One question a second goes through the chain. Returns a dict with the calls and what the breakers did."""
    switches, draw = {"main": main, "backup": backup}, rng(seed)
    luck = [{"main": draw(), "backup": draw()} for _ in range(LONGEST)]
    breakers = {name: make_breaker() for name in chain}
    limit = {"level": 10.0, "at": 0.0}             # the backup's bucket: 10 at once, then its rate
    calls = [{"t": i, "by": None, "end": None, "path": []} for i in range(min(until, LONGEST))]
    tried = {name: {"sent": 0, "failed": 0} for name in chain}
    turns = []
    events = [(float(i), i, i, 0, None) for i in range(len(calls))]        # time, tie-break, call, place in the chain, result
    seq = len(calls)

    def note(name, before, now):
        if breakers[name].state != before:
            recent = getattr(breakers[name], "recent", [])
            turns.append({"t": now, "name": name, "from": before, "to": breakers[name].state,
                          "failed": sum(not good for _, good in recent), "of": len(recent)})

    while events:
        event = min(events)
        events.remove(event)
        now, _, i, place, result = event
        if now > until:
            break
        call = calls[i]
        if result is not None:                     # an attempt ended
            name = chain[place]
            # A 429 says we are over a limit. It does not say they are down, so it is not counted.
            # A probe that gets one did get an answer: they are up. Without this, the breaker would wait for its probe for ever.
            if result != "limited" or breakers[name].state == "half-open":
                before = breakers[name].state
                breakers[name].record(result in ("ok", "limited"), now)
                note(name, before, now)
            if result == "ok":
                call["by"], call["end"] = name, now
                continue
            tried[name]["failed"] += 1
            place += 1
        while place < len(chain):                  # find the next provider that may be called
            before = breakers[chain[place]].state
            allowed = breakers[chain[place]].allow(now)
            note(chain[place], before, now)
            if allowed:
                break
            place += 1
        if place == len(chain):
            call["by"], call["end"] = "nobody", now
            continue
        name = chain[place]
        call["path"].append(name)
        tried[name]["sent"] += 1
        mode = mode_at(switches[name], now)
        result, takes = "ok", ANSWER_S[name]
        if name == "backup" and backup_per_minute:
            limit["level"] = min(10.0, limit["level"] + backup_per_minute / 60 * (now - limit["at"]))
            limit["at"] = now
            if limit["level"] < 1 - 1e-9:
                result, takes = "limited", 0
            else:
                limit["level"] -= 1
        if result == "ok":
            if mode == "refuses" or (mode == "flaky" and luck[i][name] * 100 < FLAKY_PCT):
                result, takes = "failed", REFUSAL_S
            elif mode == "hangs":
                result, takes = "failed", TIMEOUT_S
        events.append((now + takes, seq, i, place, result))
        seq += 1
    return {"calls": calls, "turns": turns, "tried": tried, "states": {n: b.state for n, b in breakers.items()}}


def summary(run):
    """Counts over the questions that have ended."""
    ended = [c for c in run["calls"] if c["by"]]
    waits = [c["end"] - c["t"] for c in ended]
    return {"main": sum(c["by"] == "main" for c in ended), "backup": sum(c["by"] == "backup" for c in ended),
            "nobody": sum(c["by"] == "nobody" for c in ended), "over_10_s": sum(w > 10 for w in waits),
            "longest": max(waits, default=0), "main_failed": run["tried"]["main"]["failed"]}


# ---------- one question through a chain, for step 1 ----------

class ProviderError(Exception):
    """What a client library raises when a call ends without a reply. `kind` is one of the names below."""

    def __init__(self, kind):
        super().__init__(kind)
        self.kind = kind


# bad_request: the request itself is wrong. bad_key: the provider does not accept our API key.
KINDS = ["overloaded", "server_error", "timeout", "rate_limited", "bad_request", "bad_key"]


def scripted(name, *outcomes):
    """A provider that plays back `outcomes`, one per call: text is returned, a kind of error is raised."""
    left = list(outcomes)

    def call(prompt):
        call.asked += 1
        outcome = left.pop(0) if len(left) > 1 else left[0]
        if outcome in KINDS:
            raise ProviderError(outcome)
        return outcome
    call.asked, call.name = 0, name
    return call


# ---------- replies with two different habits, for step 4 ----------

LABELS = ["refund", "delivery", "account", "other"]
FENCE = "`" * 3
REPLIES = {                                        # written by us. No model produced them
    "main": ['{"label": "refund"}', '{"label": "delivery"}', '{"label": "account"}', '{"label": "refund"}', '{"label": "other"}'],
    "backup": [f'{FENCE}json\n{{"label": "refund"}}\n{FENCE}', 'Here is the label: {"label": "Delivery"}', '{"label": "account"}',
               '{"label": "money back"}', "This ticket is about something else."],
}
