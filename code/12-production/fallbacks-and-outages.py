"""Fallbacks and outages: a chain of two models with a circuit breaker, and a provider we switch off.

Run:  python fallbacks-and-outages.py        no key needed, nothing is sent anywhere

Needs only the Python standard library, and code/_lib/outage_sim.py from this repository.

Everything here is a SIMULATION with a virtual clock. No model runs and no vendor was tested. The
assumptions are written at the top of outage_sim.py, and the replies in step 4 were written by us.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and the rest in Go deeper:
  1. a chain that knows which errors another provider can fix, and says who answered
  2. when to open: a share of the recent calls
  3. a breaker with a half-open state, in an outage of two minutes
  4. one check for the replies of every model
  5. the same outage without a breaker
  6. a backup that cannot carry the traffic
  7. a partial outage: one request in four fails
  8. how much two providers add, and what they share
  9. late results: a breaker that knows which call was the probe
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import outage_sim
from outage_sim import LABELS, REPLIES, NoBreaker, ProviderError, run_outage, scripted, summary


# ----- 1. the chain -----------------------------------------------------------------------------

ANOTHER_CAN_HELP = {"overloaded", "server_error", "timeout", "rate_limited"}


def ask_chain(prompt, chain):
    failed = []
    for call in chain:
        try:
            text = call(prompt)
        except ProviderError as error:
            if error.kind not in ANOTHER_CAN_HELP:
                raise
            failed.append(f"{call.name}: {error.kind}")
            continue
        return {"text": text, "served_by": call.name, "failed": failed}
    return {"text": None, "served_by": None, "failed": failed}


def step_1():
    print("1. a chain of two")
    for outcome in ("a reply", "overloaded", "timeout"):
        reply = ask_chain("Label this ticket", [scripted("main", outcome), scripted("backup", "a reply")])
        print(f"   main: {outcome:<11} -> {reply}")
        assert reply["served_by"] == ("main" if outcome == "a reply" else "backup")
    backup = scripted("backup", "a reply")
    try:
        ask_chain("Label this ticket", [scripted("main", "bad_request"), backup])
        raise SystemExit("a bad request must not be passed on")
    except ProviderError as error:
        print(f"   main: bad_request -> raised, and the backup was asked {backup.asked} times")
    assert backup.asked == 0


# ----- 2. when to open --------------------------------------------------------------------------

def should_open(results, now, window=30, least=10, share=50):
    recent = [ok for t, ok in results if t > now - window]
    failed = recent.count(False)
    return len(recent) >= least and failed * 100 >= share * len(recent)


def step_2():
    good, bad = [(t, True) for t in range(50, 62)], [(t, False) for t in range(80, 90)]
    opens = next(t for t in range(80, 90) if should_open(good + bad[:t - 79], t))
    print(f"\n2. good until 61 s, failures from 80 s: open at {opens} s")
    assert opens == 85
    assert not should_open([(1, False)] * 3, 2)


# ----- 3. the breaker ---------------------------------------------------------------------------

class Breaker:
    def __init__(self, cooldown=30):
        self.cooldown = cooldown
        self.state, self.results, self.opened_at = "closed", [], None

    def allow(self, now):
        if self.state == "closed":
            return True
        if self.state == "open" and now - self.opened_at >= self.cooldown:
            self.state = "half-open"
            return True
        return False

    def record(self, ok, now):
        if self.state == "half-open":
            self.state, self.results, self.opened_at = ("closed" if ok else "open"), [], now
        elif self.state == "closed":
            self.results.append((now, ok))
            if should_open(self.results, now):
                self.state, self.opened_at = "open", now


OUTAGE = [(60, "hangs"), (180, "up")]


def step_3_and_5():
    run = run_outage(OUTAGE, make_breaker=Breaker)
    print("\n3. main hangs from 60 s to 180 s")
    for turn in run["turns"]:
        print(f"   {turn['t']:>4.0f} s  {turn['from']} -> {turn['to']}")
    assert [(t["t"], t["to"]) for t in run["turns"]] == [(85, "open"), (115, "half-open"), (135, "open"), (165, "half-open"),
                                                        (185, "open"), (215, "half-open"), (217, "closed")]
    assert summary(run) == summary(run_outage(OUTAGE)), "the reader's breaker and the supplied one agree"
    print("\n5. the same outage, 300 questions")
    rows = {}
    for name, make in (("chain only", NoBreaker), ("with breaker", Breaker)):
        s = rows[name] = summary(run_outage(OUTAGE, make_breaker=make))
        print(f"   {name:<13} main {s['main']}, backup {s['backup']}, nobody {s['nobody']}, waited over 10 s: {s['over_10_s']}, longest {s['longest']:.0f} s")
    assert (rows["chain only"]["over_10_s"], rows["with breaker"]["over_10_s"]) == (120, 28)
    assert rows["chain only"]["longest"] == rows["with breaker"]["longest"] == 24
    assert (rows["chain only"]["backup"], rows["with breaker"]["backup"]) == (120, 157)


# ----- 4. one check for every model -------------------------------------------------------------

def read_label(text):
    """The label, or None when the reply does not hold one of ours."""
    start, end = text.find("{"), text.rfind("}")
    try:
        label = json.loads(text[start:end + 1])["label"].lower()
    except (ValueError, KeyError, TypeError, AttributeError):
        return None
    return label if label in LABELS else None


def plain(text):
    try:
        return json.loads(text)["label"]
    except ValueError:
        return None


def step_4():
    print("\n4. five replies each, written by us")
    for name, replies in REPLIES.items():
        print(f"   {name:<7} json.loads: {[plain(r) for r in replies]}\n   {'':<7} read_label: {[read_label(r) for r in replies]}")
    assert [plain(r) for r in REPLIES["backup"]] == [None, None, "account", "money back", None]
    assert [read_label(r) for r in REPLIES["backup"]] == ["refund", "delivery", "account", None, None]
    assert None not in [read_label(r) for r in REPLIES["main"]]


# ----- 6. a backup that is too small ------------------------------------------------------------

def step_6():
    print("\n6. the same outage. The backup has a limit")
    seen = {}
    for limit in (None, 60, 30):
        s = summary(run_outage(OUTAGE, backup_per_minute=limit))
        seen[limit] = (s["backup"], s["nobody"])
        print(f"   limit {limit or 'none':>4} a minute: backup answers {s['backup']}, nobody {s['nobody']}")
    assert seen == {None: (157, 0), 60: (146, 11), 30: (78, 79)}


# ----- 7. a partial outage ----------------------------------------------------------------------

def step_7():
    s, run = {}, run_outage([(60, "flaky"), (180, "up")])
    s = summary(run)
    print(f"\n7. main refuses one request in four for two minutes: breaker turns {len(run['turns'])}, backup answers {s['backup']}, nobody {s['nobody']}, longest wait {s['longest']:.0f} s")
    assert (len(run["turns"]), s["backup"], s["nobody"], s["longest"]) == (0, 24, 0, 5)


# ----- 8. two providers -------------------------------------------------------------------------

def chain_up(ups, shared_down=0.0):
    """The share of time in which at least one provider answers. `shared_down`: the share in which all fail together."""
    all_down = 1.0
    for up in ups:
        all_down *= 1 - up
    return (1 - shared_down) * (1 - all_down)


def step_8():
    month = 30 * 24 * 60
    print("\n8. minutes down in a month of 30 days")
    minutes = []
    for ups, shared in (([0.99], 0), ([0.99, 0.99], 0), ([0.99, 0.99], 0.005)):
        minutes.append(round((1 - chain_up(ups, shared)) * month))
        print(f"   {ups}, shared {shared:.1%}: {minutes[-1]}")
    assert minutes == [432, 4, 220]


# ----- 9. late results --------------------------------------------------------------------------

class TicketBreaker(outage_sim.Breaker):
    """Each period between two changes of state has a number. A result counts only in the period its call started in."""
    period = 1

    def allow(self, now):
        before = self.state
        yes = super().allow(now)
        self.period += self.state != before
        return self.period if yes else None

    def record(self, ok, now, ticket):
        if ticket != self.period:
            return
        before = self.state
        super().record(ok, now)
        self.period += self.state != before


def step_9():
    def late(breaker, *late_ticket):
        """Opens at 10 s, probes at 15 s, and an old call fails at 16 s while the probe is out."""
        tickets = [breaker.allow(i) for i in range(12)]
        for i in range(11):
            breaker.record(False, i, *([tickets[i]] if late_ticket else []))
        probe = breaker.allow(15)
        breaker.record(False, 16, *([tickets[11]] if late_ticket else []))
        after_late = breaker.state
        breaker.record(True, 17, *([probe] if late_ticket else []))
        return after_late, breaker.state
    plain_one, ticketed = late(outage_sim.Breaker(cooldown=5)), late(TicketBreaker(cooldown=5), True)
    print(f"\n9. an old call fails while the probe is out, then the probe succeeds\n   plain: {plain_one}   with tickets: {ticketed}")
    assert plain_one == ("open", "open") and ticketed == ("half-open", "closed")


if __name__ == "__main__":
    step_1()
    step_2()
    step_3_and_5()
    step_4()
    step_6()
    step_7()
    step_8()
    step_9()
    print("\nAll checks passed.")
