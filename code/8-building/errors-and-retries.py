"""Errors, timeouts and retries: a client wrapper, tested against a server that fails on purpose.

Run:  python errors-and-retries.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/fault_server.py from this repository.

What is real here. NOTHING talks to a vendor. The server is SIMULATED: a class that returns
the status codes, error types and header names Anthropic documents, in an order we choose
or draw with a seeded random number generator. Time is a virtual clock, so a "two minute"
reply takes no real time and every run prints the same numbers. The speeds, the token
counts and the rule for what a request costs are ours, chosen to be checked by hand. No
number below is a measurement of any hosted model.

The idea: a retry is a new request. Before sending it, four questions need an answer.

    did the first one run?   will the same request do better later?
    what does another attempt cost?   how long may the whole thing take?

The steps. The lesson builds 2 to 4 in Code along, 1, 6 and 7 around them, 5 and 8 to 10 in Go deeper:
  1. a timeout shorter than the reply: three requests, no answer
  2. classify: use, retry, stop or handle
  3. wait_before: the server's retry-after, or capped exponential backoff with full jitter
  4. call_with_retries: an attempt limit and a deadline, then 200 calls with injected faults
  5. key_for and run_job: a job that is delivered twice does its work once
  6. many clients retrying together, with and without jitter
  7. retries stacked on retries: 3 x 3 = 9
  8. the expected number of attempts, by formula and by simulation
  9. decorrelated jitter, and five ways to wait compared
 10. what to do when a stream fails after its 200
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from fault_server import Clock, FakeServer, Rng, JITTERS, ledger, picture, storm  # noqa: E402

# ---------- 2. which pile is this outcome in? ----------

FINISHED = ("end_turn", "tool_use")


def classify(outcome):
    """use: a finished reply.  retry: the same request may work later.
    stop: it will not, until something is fixed.  handle: a 200 that is not a finished reply."""
    hint = outcome["headers"].get("x-should-retry")       # the server knows best, when it says
    if hint == "false":
        return "stop"
    if hint == "true":
        return "retry"
    status = outcome["status"]
    if status is None:                                     # no response at all: a timeout, a dropped connection
        return "retry"
    if status == 200:
        # The status was sent before the first token. Only the stop reason says how it ended.
        if outcome.get("stream_error") or outcome["stop_reason"] not in FINISHED:
            return "handle"
        return "use"
    if status == 429 and outcome["code"] == "enforced_spend_limit_reached":
        return "stop"                                      # a monthly cap does not refill in seconds
    if status in (408, 409, 429) or status >= 500:
        return "retry"
    return "stop"                                          # 400, 401, 403, 404, 413: our mistake, not theirs


# ---------- 3. how long to wait ----------

def wait_before(outcome, failures, rng, base=1.0, cap=8.0):
    """Seconds before the next attempt, after `failures` failed attempts in a row."""
    told = outcome["headers"].get("retry-after")
    if told is not None:
        return float(told)                                 # the server measured its own queue; we did not
    ceiling = min(cap, base * 2 ** (failures - 1))         # 1, 2, 4, 8, 8, 8 ...
    return rng.uniform(0, ceiling)                         # full jitter: anywhere from now to the ceiling


# ---------- 4. the loop ----------

def call_with_retries(server, request, clock, rng, max_attempts=3, deadline_s=30.0, timeout_s=60.0):
    start, failures = clock.now, 0
    while True:
        left = deadline_s - (clock.now - start)
        # One attempt may not outlive the whole operation, whatever its own timeout says.
        outcome = server.send(request, timeout=min(timeout_s, left))
        verdict = classify(outcome)
        if verdict != "retry":
            return {"verdict": verdict, "outcome": outcome, "attempts": failures + 1}
        failures += 1
        if failures >= max_attempts:
            return {"verdict": "gave_up", "why": "attempts", "outcome": outcome, "attempts": failures}
        pause = wait_before(outcome, failures, rng)
        if (clock.now - start) + pause >= deadline_s:      # never sleep past the deadline and then send
            return {"verdict": "gave_up", "why": "deadline", "outcome": outcome, "attempts": failures}
        clock.sleep(pause)


# ---------- 5. a job that may be delivered twice ----------

def key_for(job):
    """The same for a redelivery of the same job, different for any other job.
    Built from what the job IS, never from which attempt this is."""
    return ("summary", job["ticket"], job["prompt_version"])


def run_job(job, server, clock, rng, done, notes):
    key = key_for(job)
    if key in done:                                        # already paid for: answer from memory
        return done[key]
    result = call_with_retries(server, {"input_tokens": 400, "reply_tokens": 100}, clock, rng)
    if result["verdict"] != "use":
        return None                                        # nothing saved, so a later delivery may try again
    notes.append((job["ticket"], result["outcome"]["text"]))
    done[key] = result["outcome"]["text"]                  # in production: one transaction with the note
    return done[key]


# ---------- 8. how many attempts to expect ----------

def expected_attempts(p, n):
    """Average attempts per call, when each attempt fails with chance p and at most n are made."""
    return sum(p ** k for k in range(n))                   # 1 + p + p^2 + ... + p^(n-1)


# ---------- 9. decorrelated jitter ----------

def decorrelated(failures, rng, previous, base=1.0, cap=8.0):
    """AWS's third variant. It ignores the count of failures and grows from the previous wait."""
    return min(cap, rng.uniform(base, (previous or base) * 3))


# ---------- 10. a stream that failed after its 200 ----------

def after_stream_failure(blocks, consumed, structured=False):
    """blocks: what arrived, e.g. [{"type": "text", "done": True}, {"type": "tool_use", "done": False}].
    consumed: True when any of it was shown to a person or acted on.
    Returns (action, blocks to keep)."""
    if structured:
        return ("resend", [])                              # half a JSON document is not a document
    if not consumed:
        return ("resend", [])                              # nobody saw it: start again, and count the attempt
    keep = [b for b in blocks if b["type"] == "text"]      # half a tool call or half a thought cannot be resumed
    if not keep:
        return ("resend", [])
    return ("continue", keep)


if __name__ == "__main__":
    print("EVERYTHING BELOW IS SIMULATED: a pretend server, a virtual clock, seeded randomness.\n")

    print("1. A reply of 6,000 tokens at 50 tokens a second takes 120 s. The timeout is 60 s.")
    clock = Clock()
    server = FakeServer(clock, speed=50)
    report = {"input_tokens": 2000, "reply_tokens": 6000, "max_tokens": 8000}
    answers = 0
    for attempt in range(3):                                # one try and two retries, no waiting between them
        outcome = server.send(report, timeout=60)
        answers += outcome["status"] == 200
    print(ledger(server))
    assert (server.requests, answers, clock.now) == (3, 0, 180.0)
    assert server.billed() == (6000, 18000)
    print(f"   {server.requests} requests, {answers} answers, {clock.now:.0f} s, billed {server.billed()} tokens in and out")
    clock = Clock()
    server = FakeServer(clock, speed=50)
    outcome = server.send(report, timeout=200)
    assert (outcome["status"], clock.now, server.billed()) == (200, 120.0, (2000, 6000))
    print(f"   with a 200 s timeout: 1 request, status {outcome['status']}, {clock.now:.0f} s, billed {server.billed()}")

    print("\n2. classify:")
    expect = {"ok": "use", "overloaded": "retry", "rate_limit": "retry", "spend_cap": "stop",
              "server_error": "retry", "no_retry": "stop", "bad_request": "stop", "bad_key": "stop",
              "drop": "retry", "refusal": "handle", "cut": "handle", "wrong": "use", "stream_error": "handle"}
    for fault, verdict in expect.items():
        o = FakeServer(Clock(), faults=[fault]).send({"reply_tokens": 100})
        got = classify(o)
        assert got == verdict, (fault, got)
        print(f"   {fault:<13} status {str(o['status']):<5} {o['type']:<22} stop_reason {str(o['stop_reason']):<10} -> {got}")
    slow = FakeServer(Clock()).send({"reply_tokens": 6000, "max_tokens": 8000}, timeout=60)
    assert classify(slow) == "retry" and slow["type"] == "timeout"

    print("\n3. wait_before, with no retry-after: the ceiling doubles, the wait is anywhere under it.")
    busy = FakeServer(Clock(), faults=["overloaded"]).send({})
    limited = FakeServer(Clock(), faults=[("rate_limit", 3)]).send({})
    rng = Rng(1)
    waits = [wait_before(busy, k, rng) for k in range(1, 7)]
    for k, w in enumerate(waits, 1):
        ceiling = min(8.0, 2 ** (k - 1))
        assert 0 <= w < ceiling
        print(f"   after failure {k}: ceiling {ceiling:.0f} s, this draw {w:.2f} s")
    assert wait_before(limited, 1, Rng(1)) == 3.0 and wait_before(limited, 5, Rng(1)) == 3.0
    print("   with retry-after: 3 ->", wait_before(limited, 1, Rng(1)), "s, whatever the count")

    print("\n4. call_with_retries on scripted faults:")
    scripts = [(["overloaded", "overloaded", "ok"], {}, ("use", 3)),
               (["overloaded"] * 10, {}, ("gave_up", 3)),
               (["bad_request", "ok"], {}, ("stop", 1)),
               (["refusal"], {}, ("handle", 1)),
               ([("rate_limit", 20), "ok"], {"deadline_s": 10.0}, ("gave_up", 1)),
               (["wrong"], {}, ("use", 1))]
    for faults, options, (verdict, sends) in scripts:
        clock = Clock()
        server = FakeServer(clock, faults=list(faults))
        result = call_with_retries(server, {"input_tokens": 400, "reply_tokens": 100}, clock, Rng(1), **options)
        assert (result["verdict"], server.requests) == (verdict, sends), (faults, result, server.requests)
        print(f"   {str(faults)[:44]:<44} -> {result['verdict']:<8} {server.requests} request(s), {clock.now:.2f} s"
              + (f", why: {result['why']}" if "why" in result else ""))
    clock = Clock()
    server = FakeServer(clock, speed=50)
    result = call_with_retries(server, report, clock, Rng(1))
    assert (result["verdict"], result["why"], server.requests, clock.now) == ("gave_up", "deadline", 1, 30.0)
    print(f"   the 120 s report under a 30 s deadline -> gave_up ({result['why']}), {server.requests} request, {clock.now:.0f} s")
    # A deadline no longer than the 60 s timeout leaves no room for a second attempt. A longer one does.
    for deadline, sends in ((60.0, 1), (61.0, 2)):
        clock = Clock()
        server = FakeServer(clock, speed=50)
        call_with_retries(server, report, clock, Rng(1), deadline_s=deadline)
        assert server.requests == sends, (deadline, server.requests)

    print("\n   200 calls against injected faults (seed 7), without and with retries:")
    rates = {"overloaded": 0.20, "rate_limit": 0.05, "server_error": 0.05, "drop": 0.05,
             "refusal": 0.02, "cut": 0.03, "wrong": 0.03, "bad_request": 0.02}
    table = {}
    for max_attempts in (1, 3):
        clock = Clock()
        server = FakeServer(clock, rates=rates, seed=7)
        rng, counts, wrong = Rng(1), {}, 0
        for _ in range(200):
            result = call_with_retries(server, {"input_tokens": 400, "reply_tokens": 100}, clock, rng,
                                       max_attempts=max_attempts)
            counts[result["verdict"]] = counts.get(result["verdict"], 0) + 1
            wrong += result["verdict"] == "use" and "Chrome" in result["outcome"]["text"]
        table[max_attempts] = (counts, wrong, server.requests, server.billed())
        print(f"   max_attempts={max_attempts}: {dict(sorted(counts.items()))}  wrong among 'use': {wrong}  "
              f"requests {server.requests}  billed {server.billed()}  virtual time {clock.now:.0f} s")
    assert sum(table[1][0].values()) == sum(table[3][0].values()) == 200
    assert table[3][0]["use"] > table[1][0]["use"]
    assert table[3][0].get("handle", 0) > 0 and table[3][1] > 0      # retries cannot touch these
    # The numbers the lesson quotes after step 3.
    assert table[1][0] == {"gave_up": 54, "handle": 13, "stop": 5, "use": 128} and table[1][1:3] == (7, 200)
    assert table[3][0] == {"gave_up": 7, "handle": 13, "stop": 6, "use": 174} and table[3][1:3] == (9, 272)

    print("\n5. One job, delivered twice:")
    for with_key in (False, True):
        clock = Clock()
        server = FakeServer(clock)
        done, notes = {}, []
        for delivery in (1, 2):
            job = {"ticket": 17, "prompt_version": "v3", "delivery": delivery}
            run_job(job, server, clock, Rng(1), done if with_key else {}, notes)
        print(f"   {'with' if with_key else 'without'} a key: {len(notes)} note(s) saved, {server.requests} model request(s)")
        assert (len(notes), server.requests) == ((1, 1) if with_key else (2, 2))
    assert key_for({"ticket": 17, "prompt_version": "v3", "delivery": 1}) != key_for({"ticket": 18, "prompt_version": "v3", "delivery": 1})

    print("\n6. 100 clients fail together. The server takes 20 requests a second. 3 attempts each.")
    results = {}
    for jitter in ("none", "full", "sdk"):
        s = results[jitter] = storm(clients=100, per_second=20, max_attempts=3, jitter=jitter, seed=1)
        print(f"   {jitter:<5} answered {s['ok']:>3}  gave up {s['gave_up']:>2}  requests {s['sent']}  "
              f"busiest tenth of a second of retries: {s['retry_peak']}")
    assert (results["none"]["ok"], results["none"]["sent"], results["none"]["retry_peak"]) == (60, 240, 80)
    assert (results["full"]["ok"], results["full"]["sent"], results["full"]["retry_peak"]) == (73, 245, 15)
    assert (results["sdk"]["ok"], results["sdk"]["sent"], results["sdk"]["retry_peak"]) == (69, 241, 33)
    spread = [storm(jitter="full", seed=seed)["ok"] for seed in range(1, 21)]
    assert (min(spread), max(spread)) == (67, 76)
    print(f"   full jitter, seeds 1 to 20: {min(spread)} to {max(spread)} answered")
    print("\n   no jitter, the first 4 seconds:")
    print("\n".join("   " + row for row in picture(results["none"]["events"]).splitlines() if not row.endswith("   0 ")))
    print("   full jitter, the first second:")
    print("\n".join("   " + row for row in picture(results["full"]["events"], seconds=1).splitlines()))

    five = {j: storm(max_attempts=5, jitter=j, seed=1) for j in ("none", "full")}
    assert (five["none"]["ok"], five["none"]["sent"], five["none"]["done_at"]) == (100, 300, 15.0)
    assert (five["full"]["ok"], five["full"]["sent"]) == (99, 287)
    print(f"   5 attempts: none {five['none']['ok']} answered, {five['none']['sent']} requests, last at {five['none']['done_at']:.1f} s;"
          f" full {five['full']['ok']} answered, {five['full']['sent']} requests, last at {five['full']['done_at']:.1f} s")

    print("\n7. Retries stacked on retries, against a server that is down:")
    for layers in (1, 2, 3):
        clock = Clock()
        server = FakeServer(clock, faults=["overloaded"] * 100)

        def layer(depth):
            if depth == 0:
                return classify(server.send({}))
            for _ in range(3):                              # every layer makes three attempts
                if layer(depth - 1) != "retry":
                    return "use"
            return "retry"
        layer(layers)
        assert server.requests == 3 ** layers
        print(f"   {layers} layer(s) of 3 attempts: {server.requests} requests")

    print("\n8. Expected attempts, by formula and by simulation (each attempt fails with chance 0.3):")
    assert abs(expected_attempts(0.3, 3) - 1.39) < 1e-9 and expected_attempts(1.0, 3) == 3
    clock = Clock()
    server = FakeServer(clock, rates={"overloaded": 0.3}, seed=7)
    rng, gave_up = Rng(1), 0
    for _ in range(2000):
        gave_up += call_with_retries(server, {"reply_tokens": 10}, clock, rng, deadline_s=1e9)["verdict"] == "gave_up"
    measured = server.requests / 2000
    print(f"   formula 1 + 0.3 + 0.09 = {expected_attempts(0.3, 3):.2f}; simulated {measured:.3f} over 2,000 calls")
    print(f"   gave up: formula 0.3^3 = {0.3 ** 3:.3f}; simulated {gave_up / 2000:.3f}")
    assert abs(measured - 1.39) < 0.05

    print("\n9. Five ways to wait, same storm (100 clients, 20 a second, 3 attempts, seed 1):")
    for jitter in JITTERS:
        s = storm(jitter=jitter, seed=1)
        print(f"   {jitter:<13} answered {s['ok']:>3}  requests {s['sent']}  last answer at {s['done_at']:.2f} s  retry peak {s['retry_peak']}")
    mine = storm(wait=decorrelated, seed=1)
    print(f"   decorrelated, written here: answered {mine['ok']}, requests {mine['sent']}")
    assert (mine["ok"], mine["sent"]) == (100, 201)

    print("\n10. A stream that failed after its 200:")
    cases = [([{"type": "text", "done": False}], False, False, ("resend", 0)),
             ([{"type": "text", "done": False}], True, False, ("continue", 1)),
             ([{"type": "text", "done": True}, {"type": "tool_use", "done": False}], True, False, ("continue", 1)),
             ([{"type": "thinking", "done": False}], True, False, ("resend", 0)),
             ([{"type": "text", "done": False}], True, True, ("resend", 0))]
    for blocks, consumed, structured, (action, kept) in cases:
        got = after_stream_failure(blocks, consumed, structured)
        assert (got[0], len(got[1])) == (action, kept), (blocks, got)
        print(f"   {[b['type'] for b in blocks]} consumed={consumed} structured={structured} -> {got[0]}, keep {len(got[1])} block(s)")
    print("\nAll checks passed.")
