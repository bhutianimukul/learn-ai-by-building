---
id: 8-building/errors-and-retries
title: Errors, timeouts and retries
build: A client wrapper with a timeout, a deadline and capped backoff with jitter, tested against a simulated server that fails on purpose, plus an idempotency key in Go deeper.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["api-request", "rate-limits", "stop-reason"]
widget: errors-and-retries
sources:
  - Marc Brooker, Exponential Backoff and Jitter, AWS Architecture Blog | https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/ | 2015-03-04
  - AWS Samples, aws-arch-backoff-simulator (the post's simulator) | https://github.com/aws-samples/aws-arch-backoff-simulator | opened 2026-12-25
  - AWS Builders' Library, Timeouts, retries, and backoff with jitter | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | 2019-12-05
  - Anthropic, Claude API errors | https://platform.claude.com/docs/en/api/errors | opened 2026-12-25
  - Anthropic, Handle errors | https://platform.claude.com/docs/en/api/handle-errors | opened 2026-12-25
  - Anthropic, Rate limits | https://platform.claude.com/docs/en/api/rate-limits | opened 2026-12-25
  - Anthropic Help Center, How do I pay for my Claude API usage? | https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage | opened 2026-12-25
  - Anthropic, anthropic-sdk-python source (resources/messages/messages.py) | https://github.com/anthropics/anthropic-sdk-python/blob/main/src/anthropic/resources/messages/messages.py | opened 2026-12-25
  - Anthropic, Python SDK | https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/python | opened 2026-12-25
  - Anthropic, Go SDK | https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/go | opened 2026-12-25
  - Anthropic, Streaming messages | https://platform.claude.com/docs/en/build-with-claude/streaming | opened 2026-12-25
  - Anthropic, Refusals and fallback | https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback | opened 2026-12-25
  - Anthropic, anthropic-sdk-python source (_base_client.py, _constants.py) | https://github.com/anthropics/anthropic-sdk-python/blob/main/src/anthropic/_base_client.py | opened 2026-12-25
  - OpenAI, Error codes | https://developers.openai.com/api/docs/guides/error-codes | opened 2026-12-25
  - OpenAI, Rate limits | https://developers.openai.com/api/docs/guides/rate-limits | opened 2026-12-25
  - OpenAI, Run and continue sessions (Agents API) | https://developers.openai.com/api/docs/guides/agents-api/sessions | opened 2026-12-25
  - OpenAI, openai-python source (_base_client.py, _constants.py) | https://github.com/openai/openai-python/blob/main/src/openai/_base_client.py | opened 2026-12-25
  - Brandur Leach, Designing robust and predictable APIs with idempotency, Stripe | https://stripe.com/blog/idempotency | 2017-02-22
  - Charles Covey-Brandt, Accelerating large-scale test migration with LLMs, Airbnb | https://medium.com/airbnb-engineering/accelerating-large-scale-test-migration-with-llms-9565c208023b | 2025-03-13
---

You already retry calls to ordinary services. A model API breaks four habits you bring from there. A request can take minutes, so a [[timeout]] is often a long reply and not a dead server. An attempt that fails at your end can still cost money. The limits count [[tokens|token]] as well as requests. And a status of 200 does not mean you have an answer. In this lesson you build the wrapper that decides, for every outcome, whether to use it, try again, stop, or handle it somewhere else.

### What runs on this page

- **The server is simulated.** It is a Python class that returns the status codes and error names Anthropic documents, in an order we choose or draw from a seeded random number generator. No request leaves your browser, and no model is involved.
- **Time is a virtual clock.** A "two minute" reply takes no real time, and every run prints the same numbers.
- **The speeds and costs are ours.** 50 tokens a second, and the rule for what a request costs, are round numbers you can check by hand. They measure no real model. What a real vendor does is quoted from its documentation.

## Predict

A model writes a 6,000-token report at 50 tokens a second. Your client waits 60 seconds for a reply. On a timeout it sends the request again, up to 3 attempts in all.

<predict-q id="p-timeout" kind="choice">

What happens?

- One report after about 2 minutes, from 1 request
- One report after about 3 minutes, from 2 requests
- <span data-correct>No report, after 3 minutes and 3 requests</span>
- An error at once, because 6,000 tokens is too long

<div slot="reveal">

**No report.** 6,000 ÷ 50 = 120 seconds. Each attempt is cut off at 60. A retry sends the same request, which needs the same 120 seconds.

The server was never broken. The timeout was shorter than the reply. In this page's simulation the server does not notice the hang-up, so it writes all three reports and bills 18,000 output tokens for nothing. That rule is ours. Anthropic's billing help page gives it some support: a request that times out at your end while it "was on track to succeed" is "still charged".

The page for Anthropic's Python [[SDK|sdk]], the vendor's client library, describes this case: an expected latency longer than the timeout "will result in the client ending the connection and retrying without receiving a response."

</div>
</predict-q>

## Play

Retries have a second problem, which shows only when many clients fail together. The box below is a simulation: 100 clients send a request at the same moment. The server lets 20 through each second and refuses the rest with an "overloaded" error. Each refused client waits and tries again.

Each bar is the number of requests in one tenth of a second. Three things to try:

1. It opens with no [[jitter]]: every client waits exactly 1 second, then 2. Count the spikes. How many of the 100 get an answer?
2. Guess what **Full** jitter does to the tallest retry spike, then switch it on. Each client now waits a random time, from zero up to the wait it had before.
3. Go back to **None** and set the attempts to 5. Everyone is answered. Read when the last answer came, and how many requests the server received.

<retry-storm id="storm"></retry-storm>

The player below follows one of those clients, the last one to get an answer. With the starting settings it stops twice to ask you a question.

<flow-player flow="one-client" input-from="#storm" title="One client, attempt by attempt"></flow-player>

## The idea

**A retry is a new request.** Before sending it, your code needs four answers: did the first one run, will the same request do better later, what does another attempt cost, and how long may the whole thing take?

<catch-up id="api-request">

In this lesson: every attempt is one such `POST`. A failed attempt comes back as a status that is not 200, or as nothing at all when the connection dies or your timeout fires first.

</catch-up>

Every outcome goes in one of four piles.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 240" role="img" aria-label="Four piles for an outcome: use it, retry later, stop and fix, or handle it elsewhere. Only one pile is for retries.">
  <text x="10" y="28" font-size="20">every outcome → one pile</text>
  <path class="ink" d="M8 36 L250 36"/>
  <text x="10" y="72" font-size="18">use</text>
  <text x="92" y="72" font-size="15" class="soft">200 + finished</text>
  <text x="10" y="112" font-size="18">retry</text>
  <text x="92" y="112" font-size="15" class="soft">429, 529, 5xx, no reply</text>
  <path class="ink hl" d="M6 120 Q40 126 74 119"/>
  <text x="10" y="152" font-size="18">stop</text>
  <text x="92" y="152" font-size="15" class="soft">400, 401, spend cap</text>
  <text x="10" y="192" font-size="18">handle</text>
  <text x="92" y="192" font-size="15" class="soft">200 + refusal or cut off</text>
  <text x="10" y="226" font-size="15" class="soft">only one pile is for retries</text>
</svg>
</figure>

| Pile | What arrived | Why |
|---|---|---|
| **use** | 200, and the reply says it finished | A whole answer. It can still be wrong |
| **retry** | 429 (over a rate limit), 529 (Anthropic's status for an overloaded service), 500, a dropped connection, a timeout | The same request may work later |
| **stop** | 400, 401, 403, 404, a 429 for a monthly spend cap, or a header `x-should-retry: false` | It will fail the same way until a person fixes something |
| **handle** | 200 with a [[refusal]], a reply cut off by the output limit, or an error that arrives after the 200 (with [[streaming]], the 200 is sent before the first word) | Not an error for the retry loop. It needs its own code |

<catch-up id="rate-limits">

In this lesson: a 429 for a rate limit goes in the retry pile, and its `retry-after` header says how long to wait. A 429 for a spend cap goes in the stop pile: it carries no `retry-after`, and Anthropic's documentation says it "keeps failing until access resumes".

</catch-up>

<catch-up id="stop-reason">

In this lesson: `end_turn` and `tool_use` go in the use pile. `refusal` and `max_tokens` go in the handle pile, with a status of 200.

</catch-up>

The Predict question in code, against the simulated server. Run it, then change `timeout` to `200` and run it again.

<py-cell id="i-timeout" title="A timeout shorter than the reply" uses="fault_server">
<script type="text/x-python" data-part="starter">
clock = Clock()
server = FakeServer(clock, speed=50)              # SIMULATED: 50 tokens a second
report = {"input_tokens": 2000, "reply_tokens": 6000, "max_tokens": 8000}
timeout = 60                                      # then try 200

for attempt in range(3):                          # one try, two retries
    outcome = server.send(report, timeout=timeout)
    if outcome["status"] == 200:
        break

print(ledger(server))
print(f"{server.requests} request(s), status {outcome['status']}, {clock.now:.0f} s on the clock")
print("billed, tokens in and out:", server.billed())
</script>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="A common mistake, crossed out: timeout, so send it again. The right version: timeout, so first ask whether the timeout is shorter than the reply.">
  <text x="12" y="34" font-size="21">timeout → send it again</text>
  <path class="ink no" d="M6 29 L248 22"/>
  <text x="262" y="34" font-size="17" class="soft">no</text>
  <path class="ink" d="M40 48 L40 72 M33 64 L40 74 L47 64"/>
  <text x="12" y="104" font-size="21">timeout → is my timeout shorter</text>
  <text x="12" y="132" font-size="21">than the reply?</text>
  <path class="ink hl" d="M10 141 Q90 148 172 140"/>
</svg>
</figure>

**How long to wait.** If the server sent a `retry-after` header, which gives a wait in seconds, wait that long. Otherwise use [[exponential backoff|exponential-backoff]]: the longest wait you allow, the ceiling, doubles after each failure and stops at a cap. With a first wait of 1 second and a cap of 8, the ceilings start 1, 2, 4.

<predict-q id="i-cap" kind="number" answer="8">

First wait 1 second, cap 8 seconds. What is the ceiling after the 5th failure in a row, in seconds?

<div slot="reveal">

**8.** Doubling gives 1, 2, 4, 8, then 16, and the cap holds it at 8. Without a cap, the 10th failure would wait over 8 minutes.

</div>
</predict-q>

Then add jitter: wait a random time between zero and the ceiling. You saw why in the simulation above. Without it, every client that failed together comes back together.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="Without jitter, retries arrive as spikes at 1 second and 3 seconds with nothing in between. With jitter, the same retries are spread along the time axis.">
  <text x="10" y="24" font-size="18">no jitter</text>
  <path class="ink" d="M10 96 L290 96"/>
  <path class="ink no" d="M30 96 L30 34 M100 96 L100 46 M240 96 L240 58"/>
  <text x="22" y="114" font-size="13" class="soft">0 s</text>
  <text x="92" y="114" font-size="13" class="soft">1 s</text>
  <text x="232" y="114" font-size="13" class="soft">3 s</text>
  <text x="10" y="146" font-size="18">jitter</text>
  <path class="ink" d="M10 200 L290 200"/>
  <path class="ink" d="M30 200 L30 138"/>
  <path class="ink hl" d="M48 200 L48 188 M62 200 L62 186 M78 200 L78 190 M94 200 L94 184 M112 200 L112 190 M130 200 L130 192 M150 200 L150 188 M172 200 L172 192 M196 200 L196 190 M222 200 L222 193 M250 200 L250 194"/>
  <text x="120" y="172" font-size="14" class="soft">same retries, spread out</text>
</svg>
</figure>

## Code along

Three steps. Each cell has gaps marked `____`. Replace them and press **Run**. If a gap is still there, the cell tells you which line it is on.

Already loaded: `Clock` (the virtual clock), `Rng(seed)` (the seeded random numbers) and `FakeServer` (the simulated server). `server.send(request, timeout)` returns a dictionary with `status` (`None` when no response arrived), `type`, `code`, `headers`, `stop_reason` and `text`. A real [[SDK|sdk]] raises an exception for an error. A dictionary keeps the code short.

### Step 1: sort the outcome into a pile

<py-cell id="s1-classify" title="Step 1 · classify" uses="fault_server">
<script type="text/x-python" data-part="starter">
FINISHED = ("end_turn", "tool_use")

def classify(outcome):
    hint = outcome["headers"].get("x-should-retry")       # when the server says, believe it
    if hint == "false":
        return "stop"
    if hint == "true":
        return "retry"
    status = outcome["status"]
    if status is None:                                    # a timeout or a dropped connection
        return ____
    if status == 200:
        if outcome.get("stream_error") or outcome["stop_reason"] not in FINISHED:
            return ____                                   # a 200 that is not a finished reply
        return "use"
    if status == 429 and outcome["code"] == "enforced_spend_limit_reached":
        return ____                                       # the monthly spend cap
    if status in (408, 409, 429) or status >= 500:        # the statuses Anthropic's SDK retries
        return "retry"
    return "stop"

for fault in ["ok", "overloaded", "rate_limit", "spend_cap", "bad_request", "drop", "refusal", "cut", "wrong"]:
    o = FakeServer(Clock(), faults=[fault]).send({"reply_tokens": 100})
    print(f"{fault:<12} status {str(o['status']):<5} stop_reason {str(o['stop_reason']):<11} -> {classify(o)}")
</script>
<script type="text/x-python" data-part="solution">
FINISHED = ("end_turn", "tool_use")

def classify(outcome):
    hint = outcome["headers"].get("x-should-retry")       # when the server says, believe it
    if hint == "false":
        return "stop"
    if hint == "true":
        return "retry"
    status = outcome["status"]
    if status is None:                                    # a timeout or a dropped connection
        return "retry"
    if status == 200:
        if outcome.get("stream_error") or outcome["stop_reason"] not in FINISHED:
            return "handle"                               # a 200 that is not a finished reply
        return "use"
    if status == 429 and outcome["code"] == "enforced_spend_limit_reached":
        return "stop"                                     # the monthly spend cap
    if status in (408, 409, 429) or status >= 500:        # the statuses Anthropic's SDK retries
        return "retry"
    return "stop"

for fault in ["ok", "overloaded", "rate_limit", "spend_cap", "bad_request", "drop", "refusal", "cut", "wrong"]:
    o = FakeServer(Clock(), faults=[fault]).send({"reply_tokens": 100})
    print(f"{fault:<12} status {str(o['status']):<5} stop_reason {str(o['stop_reason']):<11} -> {classify(o)}")
</script>
<script type="text/x-python" data-part="check">
def _one(fault):
    return classify(FakeServer(Clock(), faults=[fault]).send({"reply_tokens": 100}))
_piles = ("use", "retry", "stop", "handle")
assert _one("drop") in _piles and _one("refusal") in _piles and _one("spend_cap") in _piles, "Each gap is one of the four words, in quotes: \"use\", \"retry\", \"stop\" or \"handle\"."
assert _one("drop") == "retry", f"A dropped connection or a timeout gave {_one('drop')!r}. No response arrived, so nothing says the request is wrong: it goes in the retry pile. The deadline in step 3 is what stops a timeout from being retried for ever."
assert _one("refusal") != "retry", "A refusal went to the retry pile. It is a 200, and the same model usually declines the same request again, so sending it again buys nothing. It needs its own code: \"handle\"."
assert _one("refusal") == "handle", f"A refusal gave {_one('refusal')!r}. A 200 whose stop reason is not end_turn or tool_use is not a finished reply, and not something this loop can fix: \"handle\"."
assert _one("cut") == "handle", "A reply cut off by max_tokens should be \"handle\": the same request with the same cap is cut at the same place."
assert _one("stream_error") == "handle", "An error that arrives in the stream after the 200 should be \"handle\"."
assert _one("spend_cap") != "retry", "The spend cap went to the retry pile. It is a 429 like a rate limit, but it does not refill in seconds: Anthropic's page says it keeps failing until access resumes. Return \"stop\"."
assert _one("spend_cap") == "stop", f"The spend cap gave {_one('spend_cap')!r}. It should be \"stop\"."
assert _one("rate_limit") == "retry" and _one("overloaded") == "retry", "A rate limit (429) and an overload (529) should still be \"retry\". Did you change a line outside the gaps?"
assert _one("ok") == "use" and _one("wrong") == "use" and _one("bad_request") == "stop", "A finished 200 is \"use\" and a 400 is \"stop\". Did you change a line outside the gaps?"
</script>
<div data-hint>Each gap is the name of a pile as text, in quotes: <code>"use"</code>, <code>"retry"</code>, <code>"stop"</code> or <code>"handle"</code>. If you see a <code>NameError</code> such as <code>name 'stop' is not defined</code>, the quotes are missing.</div>
<div data-hint>The three gaps are, in order: no response at all, a 200 that did not finish, and the monthly cap.</div>
<div data-hint>In order: <code>"retry"</code>, <code>"handle"</code>, <code>"stop"</code>.</div>
</py-cell>

Read the last line of the output. The fault called `wrong` is a finished 200 that says Chrome where the truth is Safari. It lands in **use**. Nothing in the response marks it, so no retry loop can catch it. That takes a check on the content, which is the subject of [Structured output](#/l/8-building/structured-output) and of the module on [[evals|eval]], which measure whether answers are right.

### Step 2: how long to wait

<py-cell id="s2-wait" title="Step 2 · wait_before" uses="fault_server">
<script type="text/x-python" data-part="starter">
def wait_before(outcome, failures, rng, base=1.0, cap=8.0):
    """Seconds to wait after `failures` failed attempts in a row."""
    told = outcome["headers"].get("retry-after")          # a string such as "3", or None
    if told is not None:
        return ____                                       # the server's own number, as a float
    ceiling = ____                                        # base, doubled after each failure, never above cap
    return ____                                           # full jitter: rng.uniform(low, high)

busy = FakeServer(Clock(), faults=["overloaded"]).send({})
limited = FakeServer(Clock(), faults=[("rate_limit", 3)]).send({})
rng = Rng(1)
for failures in range(1, 7):
    print(f"after failure {failures}: wait {wait_before(busy, failures, rng):.2f} s")
print("the server said retry-after 3:", wait_before(limited, 1, rng), "s")
</script>
<script type="text/x-python" data-part="solution">
def wait_before(outcome, failures, rng, base=1.0, cap=8.0):
    """Seconds to wait after `failures` failed attempts in a row."""
    told = outcome["headers"].get("retry-after")          # a string such as "3", or None
    if told is not None:
        return float(told)                                # the server's own number, as a float
    ceiling = min(cap, base * 2 ** (failures - 1))        # base, doubled after each failure, never above cap
    return rng.uniform(0, ceiling)                        # full jitter: rng.uniform(low, high)

busy = FakeServer(Clock(), faults=["overloaded"]).send({})
limited = FakeServer(Clock(), faults=[("rate_limit", 3)]).send({})
rng = Rng(1)
for failures in range(1, 7):
    print(f"after failure {failures}: wait {wait_before(busy, failures, rng):.2f} s")
print("the server said retry-after 3:", wait_before(limited, 1, rng), "s")
</script>
<script type="text/x-python" data-part="check">
class _Quarter:                                   # a "random" source that always lands a quarter of the way
    def uniform(self, low, high): return low + 0.25 * (high - low)
    def random(self): return 0.25
_busy = FakeServer(Clock(), faults=["overloaded"]).send({})
_lim = FakeServer(Clock(), faults=[("rate_limit", 3)]).send({})
_far = FakeServer(Clock(), faults=[("rate_limit", 20)]).send({})
_q = _Quarter()
assert not isinstance(wait_before(_lim, 1, _q), str), "With retry-after you returned the header as text. Headers are strings: return float(told)."
assert wait_before(_lim, 1, _q) == 3.0 and wait_before(_lim, 5, _q) == 3.0, f"The server said retry-after 3. You returned {wait_before(_lim, 1, _q)} after 1 failure and {wait_before(_lim, 5, _q)} after 5. Return float(told) as it is: the server measured its own queue."
assert wait_before(_far, 1, _q) != 8.0, "The server said retry-after 20 and you returned 8: you cut its number down to your cap. The cap is for your own guess, not for the server's number. Return float(told) as it is. Whether 20 seconds is too long to wait is the deadline's decision, in step 3."
assert wait_before(_far, 1, _q) == 20.0, f"The server said retry-after 20. You returned {wait_before(_far, 1, _q)}. Return float(told) as it is."
_w1, _w3, _w6 = (wait_before(_busy, k, _q) for k in (1, 3, 6))
assert not (_w1 == 1.0 and abs(_w3 - 1.75) < 1e-9), "Your random wait starts at `base`, not at zero: after 3 failures, a draw a quarter of the way along gave 1.75 s, which is 1 plus a quarter of 3. Full jitter draws from zero up to the ceiling: rng.uniform(0, ceiling)."
assert _w1 != 1.0, "After the first failure you returned the ceiling itself, 1 second. That is backoff with no jitter: every client that failed together waits exactly as long. Return rng.uniform(0, ceiling)."
assert _w1 != 0.5, "After the first failure the ceiling should be `base`, 1 second. Yours is 2. The exponent starts at zero: base * 2 ** (failures - 1)."
assert _w1 != 0.625, "That is equal jitter: half the ceiling, plus a random half. It is a real strategy, and Go deeper compares it. This step asks for full jitter: rng.uniform(0, ceiling)."
assert abs(_w1 - 0.25) < 1e-9, f"After 1 failure, with a draw a quarter of the way along, the wait should be 0.25 s (ceiling 1). You returned {_w1}."
assert abs(_w3 - 1.0) < 1e-9, f"After 3 failures the ceiling is 1 * 2 * 2 = 4, so a quarter of the way is 1.0 s. You returned {_w3}."
assert _w6 != 8.0, "After 6 failures the ceiling grew to 32 seconds. The cap is 8: ceiling = min(cap, base * 2 ** (failures - 1))."
assert abs(_w6 - 2.0) < 1e-9, f"After 6 failures the ceiling is capped at 8, so a quarter of the way is 2.0 s. You returned {_w6}."
assert abs(wait_before(_busy, 2, _q, base=0.5, cap=8.0) - 0.25) < 1e-9, "wait_before must use its `base` argument, not the number 1."
assert abs(wait_before(_busy, 6, _q, base=1.0, cap=2.0) - 0.5) < 1e-9, f"wait_before must use its `cap` argument, not the number 8. With cap=2.0 the ceiling after 6 failures is 2, so a quarter of the way is 0.5 s. You returned {wait_before(_busy, 6, _q, base=1.0, cap=2.0)}."
_r = Rng(5)
assert all(0 <= wait_before(_busy, 4, _r) < 8 for _ in range(50)), "With a real generator, every wait after 4 failures must fall between 0 and 8 seconds."
</script>
<div data-hint>The ceiling is <code>min(cap, base * 2 ** (failures - 1))</code>: 1, 2, 4, 8, 8.</div>
<div data-hint>If you see <code>TypeError: unsupported operand type(s) for ^</code>: in Python <code>^</code> is not a power. Write <code>2 ** (failures - 1)</code>.</div>
<div data-hint>The three gaps: <code>float(told)</code>, the ceiling above, and <code>rng.uniform(0, ceiling)</code>.</div>
</py-cell>

### Step 3: the loop, with two limits

A retry loop needs two ways to stop. A limit on **attempts** bounds what you spend. A [[deadline]] bounds the whole operation, waits included, because a caller is waiting. The [[timeout]] of one attempt bounds neither.

<py-cell id="s3-loop" title="Step 3 · call_with_retries" uses="fault_server" needs="s1-classify,s2-wait">
<script type="text/x-python" data-part="starter">
def call_with_retries(server, request, clock, rng, max_attempts=3, deadline_s=30.0, timeout_s=60.0):
    start, failures = clock.now, 0
    while True:
        left = deadline_s - (clock.now - start)
        outcome = server.send(request, timeout=min(timeout_s, left))   # an attempt may not outlive the deadline
        verdict = classify(outcome)
        if verdict != "retry":
            return {"verdict": verdict, "outcome": outcome, "attempts": failures + 1}
        failures += 1
        if ____:                                                       # the attempts are used up
            return {"verdict": "gave_up", "why": "attempts", "outcome": outcome, "attempts": failures}
        pause = wait_before(outcome, failures, rng)
        if ____:                                                       # waiting would reach the deadline
            return {"verdict": "gave_up", "why": "deadline", "outcome": outcome, "attempts": failures}
        clock.sleep(pause)

rates = {"overloaded": 0.20, "rate_limit": 0.05, "server_error": 0.05, "drop": 0.05,
         "refusal": 0.02, "cut": 0.03, "wrong": 0.03, "bad_request": 0.02}
for max_attempts in (1, 3):
    clock = Clock()
    server = FakeServer(clock, rates=rates, seed=7)       # SIMULATED faults, drawn with a seed
    rng, counts, wrong = Rng(1), {}, 0
    for _ in range(200):
        r = call_with_retries(server, {"input_tokens": 400, "reply_tokens": 100}, clock, rng, max_attempts=max_attempts)
        counts[r["verdict"]] = counts.get(r["verdict"], 0) + 1
        wrong += r["verdict"] == "use" and "Chrome" in r["outcome"]["text"]      # the simulated wrong answer
    print(f"max_attempts={max_attempts}: {dict(sorted(counts.items()))}")
    print(f"   wrong answers among 'use': {wrong}   requests: {server.requests}   billed in and out: {server.billed()}")
</script>
<script type="text/x-python" data-part="solution">
def call_with_retries(server, request, clock, rng, max_attempts=3, deadline_s=30.0, timeout_s=60.0):
    start, failures = clock.now, 0
    while True:
        left = deadline_s - (clock.now - start)
        outcome = server.send(request, timeout=min(timeout_s, left))   # an attempt may not outlive the deadline
        verdict = classify(outcome)
        if verdict != "retry":
            return {"verdict": verdict, "outcome": outcome, "attempts": failures + 1}
        failures += 1
        if failures >= max_attempts:                                   # the attempts are used up
            return {"verdict": "gave_up", "why": "attempts", "outcome": outcome, "attempts": failures}
        pause = wait_before(outcome, failures, rng)
        if (clock.now - start) + pause >= deadline_s:                  # waiting would reach the deadline
            return {"verdict": "gave_up", "why": "deadline", "outcome": outcome, "attempts": failures}
        clock.sleep(pause)

rates = {"overloaded": 0.20, "rate_limit": 0.05, "server_error": 0.05, "drop": 0.05,
         "refusal": 0.02, "cut": 0.03, "wrong": 0.03, "bad_request": 0.02}
for max_attempts in (1, 3):
    clock = Clock()
    server = FakeServer(clock, rates=rates, seed=7)       # SIMULATED faults, drawn with a seed
    rng, counts, wrong = Rng(1), {}, 0
    for _ in range(200):
        r = call_with_retries(server, {"input_tokens": 400, "reply_tokens": 100}, clock, rng, max_attempts=max_attempts)
        counts[r["verdict"]] = counts.get(r["verdict"], 0) + 1
        wrong += r["verdict"] == "use" and "Chrome" in r["outcome"]["text"]      # the simulated wrong answer
    print(f"max_attempts={max_attempts}: {dict(sorted(counts.items()))}")
    print(f"   wrong answers among 'use': {wrong}   requests: {server.requests}   billed in and out: {server.billed()}")
</script>
<script type="text/x-python" data-part="check">
def _run(faults, **options):
    _c = Clock()
    _s = FakeServer(_c, faults=list(faults))
    _r = call_with_retries(_s, {"input_tokens": 400, "reply_tokens": 100}, _c, Rng(1), **options)
    return _r, _s.requests, _c.now
_r, _n, _t = _run(["overloaded"] * 10)
assert _n <= 4, f"Against a server that is always overloaded, your loop sent {_n} requests with max_attempts=3, and stopped for another reason. The first gap is the attempt limit: failures >= max_attempts."
assert _n != 4, "With max_attempts=3 your loop sent 4 requests. max_attempts counts the first try too: stop when failures >= max_attempts, not when failures > max_attempts."
assert _n != 2, "With max_attempts=3 your loop sent only 2 requests. Stop when failures >= max_attempts."
assert (_r["verdict"], _r.get("why"), _n) == ("gave_up", "attempts", 3), f"Against a server that is always overloaded, expect gave_up (attempts) after 3 requests. You got {_r['verdict']} ({_r.get('why')}) after {_n}."
_r, _n, _t = _run(["overloaded"] * 10, max_attempts=2)
assert _n == 2, f"With max_attempts=2 your loop sent {_n} requests, not 2. Compare `failures` with the argument `max_attempts`, not with the number 3."
_r, _n, _t = _run(["overloaded", "overloaded", "ok"])
assert (_r["verdict"], _n) == ("use", 3), f"Two overloads and then a good reply should be \"use\" after 3 requests. You got {_r['verdict']} after {_n}."
_r, _n, _t = _run([("rate_limit", 6), ("rate_limit", 6), "ok"], deadline_s=10.0, max_attempts=5)
assert _t < 10.0, f"The deadline was 10 s and your loop was still running at {_t:.0f} s. The server asked for 6 s twice. After the first wait, 6 s have gone, and another 6 would pass the deadline. Count the time already spent: (clock.now - start) + pause >= deadline_s."
assert (_r["verdict"], _r.get("why"), _n) == ("gave_up", "deadline", 2), f"Two waits of 6 s do not fit in 10 s. Expect gave_up (deadline) after 2 requests. You got {_r['verdict']} ({_r.get('why')}) after {_n}."
_c = Clock(); _c.sleep(100.0)                         # a call that starts when the clock already reads 100 s
_s = FakeServer(_c, faults=[("rate_limit", 3), "ok"])
_r = call_with_retries(_s, {"input_tokens": 400, "reply_tokens": 100}, _c, Rng(1), deadline_s=10.0)
assert _r["verdict"] == "use", f"A call that began at 100 s on the clock, with a 3 s wait and a 10 s deadline, should succeed on its second attempt. Yours returned {_r['verdict']} ({_r.get('why')}). The deadline counts from this call's start: use (clock.now - start), not clock.now."
_r, _n, _t = _run(["bad_request", "ok"])
assert (_r["verdict"], _n) == ("stop", 1), "A 400 must return \"stop\" after one request."
_r, _n, _t = _run(["refusal"])
assert (_r["verdict"], _n) == ("handle", 1), "A refusal must return \"handle\" after one request."
</script>
<div data-hint>The first gap compares two numbers you already have: <code>failures</code> and <code>max_attempts</code>. Three attempts means three requests.</div>
<div data-hint>The second gap: time already spent is <code>clock.now - start</code>. Add <code>pause</code>. If that reaches <code>deadline_s</code>, stop.</div>
</py-cell>

These counts come from the simulated server, with faults drawn at rates we chose. With one attempt, 128 of 200 calls end in **use**. With three, 174 do, for 272 requests in place of 200. Retries turned 54 give-ups into 7.

They did not fix the rest. 13 calls still end in **handle**, and 6 in **stop**. Of the 174 in **use**, 9 are the wrong answer. Retries fix only what was temporary.

The deadline also disarms the Predict trap. Under its default deadline of 30 seconds, this loop sends the 120-second report once and gives up at 30 seconds. It does not send it three times.

### The loop cannot see a job that arrives twice

Something above your loop can repeat the whole job. A queue delivers "summarise ticket 17". The worker calls the model, saves a note, and dies before it can confirm. The queue delivers the job again: a second request, a second bill and a second note.

We found no documented way, at either vendor, to make a message request safe to repeat (details under In real models). So the protection goes around your own work. Name the work from what it is, such as `("summary", 17, "v3")`: the action, the ticket and the prompt version. Store the result under that name, and look the name up before you call the model. That name is an [[idempotency key|idempotency-key]].

<predict-q id="i-key" kind="choice">

A teammate adds the delivery number to the key, so the second delivery is named `("summary", 17, "v3", 2)`. What happens when it arrives?

- The stored note is returned, and the model is not called
- <span data-correct>The model is called again, and a second note is saved</span>
- The queue refuses the job

<div slot="reveal">

**The model is called again.** Nothing is stored under the new name. A key says what the work is, never which attempt this is. You write this as code in Go deeper, under [Idempotency, in full](#/l/8-building/errors-and-retries~idempotency-in-full).

</div>
</predict-q>

## Break it

<break-it id="b1">

**Experiment 1: take the jitter out.** 100 clients, a server that takes 20 a second, 3 attempts each. Without jitter the waits are exactly 1 second, then 2 seconds.

<predict-q id="b1-p" kind="number" answer="60">

Without jitter, how many of the 100 clients get an answer? Work it out: the server takes 20 at each moment that requests arrive.

</predict-q>

<py-cell id="b1-cell" uses="fault_server">
<script type="text/x-python" data-part="starter">
for jitter in ["none", "full", "sdk"]:                    # sdk: 75% to 100% of the ceiling
    s = storm(clients=100, per_second=20, max_attempts=3, jitter=jitter, seed=1)
    print(f"{jitter:<5} answered {s['ok']:>3}   gave up {s['gave_up']:>2}   requests {s['sent']}   "
          f"most retries in one tenth of a second: {s['retry_peak']}")

answered = [storm(jitter="full", seed=seed)["ok"] for seed in range(1, 21)]
print("full jitter, seeds 1 to 20: from", min(answered), "to", max(answered), "answered")
print()
print("full jitter, seed 1: requests in each tenth of the first second")
print(picture(storm(jitter="full", seed=1)["events"], seconds=1))
</script>
</py-cell>

<div slot="why">

**60.** All 100 arrive at 0 seconds and 20 get through. The other 80 all come back at 1 second: 20 more. The last 60 all come back at 3 seconds: 20 more, and 40 have used their three attempts. The server sat idle between the spikes.

With full jitter the same clients sent about as many requests, 245 against 240, and 73 were answered. The tallest burst of retries fell from 80 in a tenth of a second to 15. Seeds 1 to 20 give 67 to 76 answered.

The `sdk` row is the jitter in both vendors' Python SDKs. It spreads the retries over only a quarter of the wait: 69 answered, with a burst of 33.

All of this is the simulation, and it is a toy: every reply is instant, and a refused request costs the server nothing. It measures no real service.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: retries on top of retries.** Your worker makes 3 attempts. Inside each attempt it calls an SDK, which makes 3 attempts of its own. The server is down.

<predict-q id="b2-p" kind="number" answer="9">

How many requests reach the server for one job?

</predict-q>

<py-cell id="b2-cell" uses="fault_server">
<script type="text/x-python" data-part="starter">
def requests_for(layers):
    server = FakeServer(Clock(), faults=["overloaded"] * 100)     # SIMULATED: always overloaded

    def attempt(depth):
        if depth == 0:
            return classify(server.send({}))
        for _ in range(3):                                # every layer makes three attempts
            if attempt(depth - 1) != "retry":
                return "use"
        return "retry"

    attempt(layers)
    return server.requests

for layers in (1, 2, 3):
    print(layers, "layer(s) of 3 attempts:", requests_for(layers), "requests")
</script>
</py-cell>

<div slot="why">

**9.** Layers multiply: 3 × 3. A third layer, such as a queue that redelivers three times, makes 27. The load on the server is highest exactly when it is down.

OpenAI's rate limit guide has the same sum: "three attempts in a worker with two SDK retries each can send nine requests." Its advice is the fix: "If your worker manages retries, disable SDK retries so the two layers don't multiply attempts." Retry in one place.

</div>
</break-it>

## In real models

What lasts, whatever the vendor:

- **A timeout says nothing about the server.** Set it from the longest reply you allow, or stream and time the gaps between chunks.
- **Only temporary failures go in the retry pile.** A refusal, a cut-off reply and a wrong answer are 200s. A spend cap is a 429 that does not clear.
- **Retry in one place, with an attempt limit and a deadline.** The SDK already retries. Know its numbers before you wrap it.
- **Limits count tokens.** One large request can use the allowance of many small ones.
- **Idempotency is yours to build.** Name the work, store the result, and check before you call.

<right-now checked="2026-12-25">

**What the two vendors' Python SDKs do before your code sees an error.** <claim-tag kind="documented"></claim-tag>

| | Anthropic | OpenAI |
|---|---|---|
| Retries by default | 2, "three attempts in all" | 2 in Python, TypeScript, Go, Java and Ruby; 3 in .NET |
| What is retried | "connection errors, timeouts, and the statuses 408, 409, 429, and 500 and above", unless `x-should-retry` says otherwise | The guide names "a rate limit (HTTP `429`) or model overload (HTTP `503`)" as examples |
| Wait with `retry-after` | "the SDK waits as long as the header says" | "By default, Python 3.74.1 and Go 4.15.0 return the error if the wait exceeds two minutes." |
| Wait without it | "exponential backoff from 0.5 to 8 seconds" | The source has the same two constants, 0.5 and 8.0 |
| Jitter (source code) | `jitter = 1 - 0.25 * random()` | the same line |
| Source read on `main` | anthropic 2.25.0 | openai 3.76.1 |
| Timeout | "non-streaming requests time out after 10 minutes"; a started stream "fails after 5 minutes with no data" | 600 seconds, 5 to connect (source) |
| An error inside a stream | "The SDK doesn't retry an error in a stream." | Its guide advises you: "don't automatically replay a request after consuming output". It says nothing here about what the SDK does |

Our arithmetic from those constants: the first retry waits 0.375 to 0.5 seconds and the second 0.75 to 1 second. With no `retry-after`, the default retries are used up within about 1.5 seconds of waiting. An overload that lasts longer reaches your code.

**Names differ.** Overload is `529 overloaded_error` at Anthropic and `503` with the code `server_is_overloaded` at OpenAI. A handler that catches only rate limit errors misses both. <claim-tag kind="documented"></claim-tag>

**Rate limits.** Anthropic counts "requests per minute (RPM), input tokens per minute (ITPM), and output tokens per minute (OTPM)", each on its own. OpenAI lists requests and tokens per minute and per day, and says limits "can be hit across any of the options depending on what occurs first." Both can also refuse traffic that grows too fast while under every limit: Anthropic calls it a ramp limit, OpenAI's code is `slow_down`. <claim-tag kind="documented"></claim-tag>

**Idempotency.** We found no idempotency key in Anthropic's reference for creating a message, and none in OpenAI's reference for creating a response. OpenAI does document an `Idempotency-Key` header for a neighbouring API, messages in an Agents API session, with a "24-hour replay window". <claim-tag kind="documented"></claim-tag> Both Python SDKs create a key per request in their source and reuse it across retries, but we found no line in either client that sets the header to send it in. <claim-tag kind="inferred"></claim-tag>

**What a failed attempt costs.** Anthropic's billing help page: "Failed requests aren't charged." But: "If your client disconnects or times out in the middle of a request that was on track to succeed, that request is still charged." And its refusals page: "A refusal partway through is billed." <claim-tag kind="documented"></claim-tag> The help page does not say how many tokens are charged. For OpenAI we found no billing statement for a request the client gave up on. Its error guide says only "The server may still be processing the request." Neither vendor says whether the server stops writing when you hang up. <claim-tag kind="not-public"></claim-tag>

Sources: [Anthropic: API errors](https://platform.claude.com/docs/en/api/errors) · [Anthropic Help Center: paying for API usage](https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage) · [Anthropic: Python SDK](https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/python) · [Anthropic: rate limits](https://platform.claude.com/docs/en/api/rate-limits) · [Anthropic: refusals and fallback](https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback) · [Anthropic SDK source](https://github.com/anthropics/anthropic-sdk-python/blob/main/src/anthropic/_base_client.py) · [OpenAI: error codes](https://developers.openai.com/api/docs/guides/error-codes) · [OpenAI: rate limits](https://developers.openai.com/api/docs/guides/rate-limits) · [OpenAI: Agents API sessions](https://developers.openai.com/api/docs/guides/agents-api/sessions) · [OpenAI SDK source](https://github.com/openai/openai-python/blob/main/src/openai/_base_client.py)

</right-now>

### Two teams, two kinds of retry

The first card is a payments company. To be plain about it: it is from 2017, it reports no measured result, and it is not an AI story. It shows the server-side fix that we found documented for neither vendor's message endpoint. Read the problem and decide what you would build before you open the answer.

<wild-card id="stripe-idempotency-keys" ask></wild-card>

The second is a retry for the pile this lesson's loop cannot touch: a reply that arrives whole and is wrong.

<wild-card id="airbnb-retry-until-valid"></wild-card>

**What to do with this as an engineer**

1. Find out what your SDK retries, and decide which layer owns retries. Set the other to zero.
2. Give every call a deadline, and choose the timeout from the longest reply you allow.
3. Sort outcomes into the four piles. Count refusals and cut-off replies separately: an error rate never shows them.
4. On a 429, read `retry-after` and the error code before you wait.
5. Name each piece of work, and check the name before you call the model.

When retries are not enough, the next steps are a second model, a circuit breaker (stop calling for a while after repeated failures), a gateway (one service that all your model calls pass through) and budgets. They are planned for module 12: [Provider outages and fallbacks](#/l/12-production/fallbacks-and-outages), [A model gateway](#/l/12-production/a-model-gateway), [Budgets and graceful failure](#/l/12-production/budgets-and-graceful-failure).

## Go deeper

### Where the comparison with an ordinary service stops

| With an ordinary service | With a model API |
|---|---|
| A request takes milliseconds, so a timeout of a few seconds means trouble | A long reply takes minutes. The time depends on how much the model writes, which you only cap |
| A retry of a read is free | An attempt can be billed even when you never see the reply |
| A retry of the same request gives the same answer | A model picks each word with some randomness ([[sampling]]), so a repeat can give a different answer |
| The limit counts requests | The limit counts requests, input tokens and output tokens |
| 200 means it worked | 200 means the request was processed. The stop reason says the rest |
| The server offers an idempotency key | For message requests, we found none documented |

### The error map, two vendors

Read on 25 December 2026. <claim-tag kind="documented"></claim-tag>

| What happened | Anthropic | OpenAI | Pile |
|---|---|---|---|
| Too many requests or tokens | 429 `rate_limit_error`, usually with `retry-after` | 429, code `rate_limit_exceeded` | retry, after the wait |
| Traffic grew too fast | 429, code `ramp_limit_exceeded` | 429, code `slow_down` | retry, then send less and grow slowly |
| A spend cap, an empty balance or a billing problem | 429, code `enforced_spend_limit_reached`, no `retry-after`. A limit you set: 400. A billing problem: 402 `billing_error` | 429, codes such as `organization_spend_limit_exceeded`, `credit_balance_exhausted` | stop |
| The service is overloaded | 529 `overloaded_error` | 503, code `server_is_overloaded` | retry |
| A fault on their side | 500 `api_error` | 500 | retry, unless `x-should-retry: false` |
| Their time limit was reached | 504 `timeout_error`, or 500 with that type | not read | retry only with a plan: stream, or batch |
| Your request is wrong | 400, 401, 403, 404, 413 | 400, 401, 403, 404 | stop |
| The model declined | 200, `stop_reason: "refusal"` | not read for a 200 | handle |
| A policy check blocked the request | not read | 400: "stop retries and cancel queued copies of the request" | stop |

Three details from those pages change code:

- **The server can overrule the status.** Both vendors send `x-should-retry`. Anthropic: "Don't retry if the response's `x-should-retry` header is `false`". OpenAI: "A value of `true` doesn't override cancellation, replay safety, or your limits."
- **A 429 means the request did not run.** Anthropic's Go SDK page says of a 429 and of a failure to connect: "In both cases, the API hasn't processed the request". Its billing help page says "Failed requests aren't charged." <claim-tag kind="documented"></claim-tag> A dropped connection or a timeout at your end is different: if the request "was on track to succeed", it "is still charged".
- **Do not schedule a retry from the wrong header.** OpenAI: "Don't use `x-ratelimit-reset-*` to schedule a retry. These headers describe when limits reset." Use `retry-after`. OpenAI also sends `retry-after-ms`, in milliseconds, and says to read it first.

### Four clocks, not one

"The timeout" is four different limits.

| Clock | What it bounds | A number to start from |
|---|---|---|
| Connect | Reaching the server at all | Seconds. Both Python SDKs use 5 |
| First byte | The wait before anything comes back | For a streamed reply: the model's thinking time |
| Idle | The gap between two chunks of a stream | Anthropic's Python SDK: 5 minutes |
| Deadline | The whole operation, every attempt and every wait | What your caller can stand |

Without streaming there is only one long silence, and you cannot tell a slow reply from a dead connection. Anthropic's errors page gives the reason to stream long requests: "Some networks might drop idle connections after a variable period of time, which can cause the request to fail or time out without receiving a response from Anthropic." How a stream is read is the subject of [Streaming](#/l/8-building/streaming).

Anthropic's Python SDK guards a related trap, and only while you keep its default timeout. Its page says it "raises a `ValueError` if a non-streaming request is expected to take longer than approximately 10 minutes", and that "Passing `stream=True` or overriding the `timeout` option at the client or request level disables this error." <claim-tag kind="documented"></claim-tag> So it does not catch the Predict case: there you set a 60-second timeout yourself, which turns the check off, and 6,000 tokens is far below what it looks for. Its source estimates the time from `max_tokens`: one hour for 128,000 tokens, in proportion. By our arithmetic the error starts above 21,333, or lower for a few older models that have a fixed limit in the source.

For an ordinary service you can pick a timeout from a latency percentile. The AWS Builders' Library describes choosing "an acceptable rate of false timeouts (such as 0.1%)" and reading the matching percentile. For a model call the time is mostly the length of the reply, so the percentile that matters is of your own replies' lengths, and the cap you set bounds it.

OpenAI's guide puts the deadline rule in one line: "A per-attempt timeout doesn't bound the whole operation." And its example is the check in your step 3: "if you have 10 seconds left and the server asks you to wait 90 seconds, don't retry early."

### Limits that count tokens

Anthropic keeps three allowances for each model: requests, input tokens and output tokens. Any one of them running out gives a 429.

On Anthropic's Start tier, Claude Haiku 5.5 is listed at 4,000 requests, 2,000,000 input tokens and 400,000 output tokens a minute. A job that sends 50,000-token documents reaches the input limit at 40 requests a minute, a hundredth of the request limit (our arithmetic).

Details that decide how you pace work:

- **The bucket refills steadily.** Anthropic uses "the [[token bucket|token-bucket]] algorithm", so "a rate of 60 requests per minute (RPM) might be enforced as 1 request per second." A burst at the top of a minute fails even though the minute's total is legal.
- **Output is counted differently by the two vendors.** Anthropic: output limits "count only the tokens that the model generates. Setting a higher `max_tokens` … value has no rate limit downside." OpenAI: "An output limit that's too high can cause rate limit errors."
- **Cached input can be free of the limit.** With [[prompt caching|prompt-caching]], the vendor reuses its work on the start of a request that repeats a recent one. Anthropic's input limit counts "only uncached input tokens".
- **A failed attempt can use allowance.** OpenAI: "Each unsuccessful request can count toward your per-minute limit." Anthropic: "A refused request counts against your rate limits, whether or not it's billed."
- **Start slowly.** Anthropic's advice for bulk work: "Start scheduled or bulk jobs at a low rate and spread requests evenly, rather than sending everything at once."

The cheapest retry is the request you did not send. Pacing your own traffic with a bucket of your own is planned for [Rate limits, timeouts and retries](#/l/12-production/rate-limits-and-timeouts).

### What a retry costs

Say each attempt fails with chance p, each time on its own, and you allow n attempts. You always make the first. You make the second only if the first failed: chance p. The third only if two failed: p × p. So the average number of attempts is

$$1 + p + p^2 + \dots + p^{n-1}$$

and the chance of giving up is $p^n$. With p = 0.3 and n = 3: 1 + 0.3 + 0.09 = 1.39 attempts on average, and 0.3³ = 2.7% of calls give up.

<py-cell id="d1-expected" title="Exercise · expected attempts" uses="fault_server">
<script type="text/x-python" data-part="starter">
def expected_attempts(p, n):
    """Average attempts per call: each fails with chance p, at most n are made."""
    return ____

clock = Clock()
server = FakeServer(clock, rates={"overloaded": 0.3}, seed=7)       # SIMULATED
rng, gave_up = Rng(1), 0
for _ in range(2000):
    r = call_with_retries(server, {"reply_tokens": 10}, clock, rng, deadline_s=1e9)
    gave_up += r["verdict"] == "gave_up"
print("formula  ", round(expected_attempts(0.3, 3), 3), "attempts,", round(0.3 ** 3, 3), "give up")
print("simulated", server.requests / 2000, "attempts,", gave_up / 2000, "give up")
print("in an outage, p = 1:", expected_attempts(1.0, 3))
</script>
<script type="text/x-python" data-part="solution">
def expected_attempts(p, n):
    """Average attempts per call: each fails with chance p, at most n are made."""
    return sum(p ** k for k in range(n))

clock = Clock()
server = FakeServer(clock, rates={"overloaded": 0.3}, seed=7)       # SIMULATED
rng, gave_up = Rng(1), 0
for _ in range(2000):
    r = call_with_retries(server, {"reply_tokens": 10}, clock, rng, deadline_s=1e9)
    gave_up += r["verdict"] == "gave_up"
print("formula  ", round(expected_attempts(0.3, 3), 3), "attempts,", round(0.3 ** 3, 3), "give up")
print("simulated", server.requests / 2000, "attempts,", gave_up / 2000, "give up")
print("in an outage, p = 1:", expected_attempts(1.0, 3))
</script>
<script type="text/x-python" data-part="check">
try:
    _one = expected_attempts(1.0, 3)
except ZeroDivisionError:
    raise AssertionError("expected_attempts(1.0, 3) divided by zero. A formula that divides by (1 - p) breaks in an outage, when p is 1. Add the n terms instead: sum(p ** k for k in range(n)).")
assert abs(expected_attempts(0.3, 3) - 1 / 0.7) > 1e-6, "You returned 1 / (1 - p), about 1.43. That is the average with no limit on attempts. With at most 3, the sum stops after three terms: 1 + 0.3 + 0.09."
assert abs(expected_attempts(0.3, 3) - 0.417) > 1e-6, "You added p + p^2 + p^3 = 0.417. The first attempt always happens, so the sum starts at 1: p ** 0. Use range(n), not range(1, n + 1)."
assert abs(expected_attempts(0.3, 3) - 1.39) < 1e-9, f"With p = 0.3 and n = 3 the answer is 1 + 0.3 + 0.09 = 1.39. You returned {expected_attempts(0.3, 3)}."
assert expected_attempts(0.0, 3) == 1, "If nothing ever fails, every call makes exactly 1 attempt."
assert _one == 3, f"If every attempt fails, every call makes all n attempts: 3. You returned {_one}."
assert abs(expected_attempts(0.5, 2) - 1.5) < 1e-9, "With p = 0.5 and n = 2 the answer is 1 + 0.5 = 1.5."
</script>
<div data-hint>The terms are <code>p ** 0</code>, <code>p ** 1</code>, up to <code>p ** (n - 1)</code>. <code>range(n)</code> gives exactly those exponents.</div>
<div data-hint>If you see <code>ZeroDivisionError</code>: your formula divides by <code>(1 - p)</code>, and the last line of the cell calls it with p = 1, an outage. <code>1 / (1 - p)</code> is the sum for unlimited attempts. <code>(1 - p ** n) / (1 - p)</code> is the right sum for n attempts, except at p = 1. Adding the n terms works for every p.</div>
</py-cell>

The simulation gives 1.385 attempts over 2,000 calls, against 1.39, and 2.1% giving up against 2.7%.

The formula's assumption is that failures are independent. In an outage they are not: p goes to 1 for everyone, and every client makes all n attempts. The load on the server triples at the moment it is weakest. The Builders' Library has the phrase for it: "Retries are "selfish."" That is the reason for the attempt limit, for jitter, and for the stronger tools of module 12.

What an attempt costs in money depends on its pile. An attempt refused with a 429 wrote nothing, and Anthropic's billing page says "Failed requests aren't charged." A refusal partway through is billed, by Anthropic's refusals page. A reply cut off by the cap is a 200 with its usage, so you pay for every token of it. And a request you timed out on is still charged at Anthropic if it was on track to succeed. We found no statement from OpenAI for that case.

### Why jitter works, and which kind

Take N clients that failed in the same instant, and a ceiling of w seconds.

1. Without jitter, each waits exactly w. All N return in the same instant.
2. With full jitter, each waits a random time from 0 to w. The N returns are spread over w seconds: about N ÷ w a second.
3. A server that takes C a second can serve the spread arrivals as they come. Of a spike it can serve only what its burst allows, and the rest have spent an attempt for nothing.

With 80 clients and w = 1, that is 80 at once against about 8 in each tenth of a second. The cell in experiment 1 showed 80 against a busiest tenth of 15.

The AWS post compares three kinds. Full jitter is the one you wrote. Equal jitter keeps half of the ceiling fixed and randomises the other half. Decorrelated jitter forgets the count of failures and draws each wait between the base and three times the previous wait. Write the third.

<py-cell id="d2-jitters" title="Exercise · decorrelated jitter, and five ways to wait" uses="fault_server">
<script type="text/x-python" data-part="starter">
def decorrelated(failures, rng, previous, base=1.0, cap=8.0):
    """previous: this client's last wait, or None before its first. `failures` is not used."""
    return ____            # a random time from base to 3 times the previous wait, never above cap

for jitter in JITTERS:                                    # the five supplied versions
    s = storm(jitter=jitter, seed=1)
    print(f"{jitter:<13} answered {s['ok']:>3}  requests {s['sent']}  last answer at {s['done_at']:5.2f} s  retry peak {s['retry_peak']}")
mine = storm(wait=decorrelated, seed=1)
print(f"yours         answered {mine['ok']:>3}  requests {mine['sent']}")
</script>
<script type="text/x-python" data-part="solution">
def decorrelated(failures, rng, previous, base=1.0, cap=8.0):
    """previous: this client's last wait, or None before its first. `failures` is not used."""
    return min(cap, rng.uniform(base, (previous or base) * 3))

for jitter in JITTERS:                                    # the five supplied versions
    s = storm(jitter=jitter, seed=1)
    print(f"{jitter:<13} answered {s['ok']:>3}  requests {s['sent']}  last answer at {s['done_at']:5.2f} s  retry peak {s['retry_peak']}")
mine = storm(wait=decorrelated, seed=1)
print(f"yours         answered {mine['ok']:>3}  requests {mine['sent']}")
</script>
<script type="text/x-python" data-part="check">
class _At:
    def __init__(self, f): self.f = f
    def uniform(self, low, high): return low + self.f * (high - low)
    def random(self): return self.f
try:
    _first = decorrelated(1, _At(0.25), None)
except TypeError:
    raise AssertionError("Before a client's first wait, `previous` is None, and None * 3 is an error. Use (previous or base) * 3.")
assert abs(_first - 1.5) < 1e-9, f"With no previous wait, the range is from base (1) to 3 * base (3). A quarter of the way is 1.5. You returned {_first}. The low end of the range is `base`, not 0."
_second = decorrelated(2, _At(0.25), 2.0)
assert abs(_second - 2.25) < 1e-9, f"With a previous wait of 2, the range is 1 to 6, and a quarter of the way is 2.25. You returned {_second}. The top of the range is 3 times the previous wait, not 3 times `base` and not a power of `failures`: (previous or base) * 3."
assert decorrelated(3, _At(0.9), 8.0) == 8.0, f"With a previous wait of 8 the range reaches 24. The cap is 8: wrap the draw in min(cap, ...). You returned {decorrelated(3, _At(0.9), 8.0)}."
_wide = decorrelated(1, _At(0.25), None, base=2.0, cap=50.0)
assert abs(_wide - 3.0) < 1e-9, f"decorrelated must use its `base` argument, not the number 1. With base=2.0 and no previous wait, the range is 2 to 6, so a quarter of the way is 3.0. You returned {_wide}."
_low = decorrelated(1, _At(0.25), None, base=2.0, cap=2.5)
assert _low == 2.5, f"decorrelated must use its `cap` argument, not the number 8. With base=2.0 and cap=2.5 the draw of 3.0 is cut to 2.5. You returned {_low}."
_s = storm(wait=decorrelated, seed=1)
assert (_s["ok"], _s["sent"]) == (100, 201), f"In the storm your version should match the supplied one: 100 answered from 201 requests. Yours: {_s['ok']} from {_s['sent']}."
</script>
<div data-hint>If you see <code>TypeError … NoneType</code>: before a client's first wait, <code>previous</code> is <code>None</code>. Use <code>(previous or base)</code>.</div>
<div data-hint>The draw is <code>rng.uniform(base, (previous or base) * 3)</code>. Then cap it.</div>
</py-cell>

| Strategy | Answered | Requests | Last answer at | Most retries in a tenth of a second |
|---|---|---|---|---|
| none | 60 | 240 | 3.00 s | 80 |
| full | 73 | 245 | 2.91 s | 15 |
| equal | 79 | 241 | 2.96 s | 17 |
| sdk (75% to 100%) | 69 | 241 | 2.88 s | 33 |
| decorrelated | 100 | 201 | 9.34 s | 7 |

Read this table with care. It is one seed of a toy.

- Decorrelated jitter answers everyone because it waits longer: its shortest wait is the base, 1 second, and its last answer comes at 9.34 seconds against 3. It bought success with time.
- Equal jitter beats full jitter here. In the AWS post it is the loser: it "does slightly more work than "Full Jitter", and takes much longer." The two simulations differ. Theirs models many writers competing for one database row. Ours has a capacity limit and a fixed number of attempts, where a longer average wait reaches more of the server's time.
- What both show is the first row. The post: "The no-jitter exponential backoff approach is the clear loser."

So the ranking of jitters depends on the system. In both of these simulations, no jitter came last.

One more case. A `retry-after` that is the same for every refused client lines them up again. Both vendors say to wait at least that long, so waiting the stated time plus a small random extra obeys the header and breaks the line. That is our reasoning, not a vendor's instruction. <claim-tag kind="inferred"></claim-tag>

### A 200 that fails later

A streamed reply sends its status before its first token. So three things can happen after a 200 that no status code reports:

1. **An error event.** Anthropic: "during periods of high usage, you might receive an `overloaded_error`, which would normally correspond to an HTTP 529 in a non-streaming context".
2. **The connection drops.** Anthropic: "No error event arrives".
3. **It stalls**, and your idle timeout fires.

Anthropic's SDK does not retry here, and OpenAI tells you not to replay output you have consumed. What you do depends on who has seen the partial reply.

- **Nobody has.** Your code was collecting the text to use at the end. Send the request again, and count it as an attempt.
- **A person has read half of it, or code has acted on it.** OpenAI: "Never replay a stream you've already started reading" and "Don't repeat work or replay output the user already received." A new request writes a different second half. The option Anthropic documents is to continue: keep what arrived and ask the model to go on from there. For Claude 4.6 and later models, "add a user message that instructs the model to continue from where it left off."
- **The partial reply is not plain text.** A reply is a list of blocks: text, a [[tool call|tool-call]] (a request to run one of your functions), or the model's thinking. Anthropic: "Tool use and thinking blocks cannot be partially recovered. You can resume streaming from the most recent text block." And for [[structured output|structured-output]], a reply that must fit a JSON format: "don't continue from the partial output. Discard it and send the request again."

<py-cell id="d3-stream" title="Exercise · after a stream fails" uses="fault_server">
<script type="text/x-python" data-part="starter">
def after_stream_failure(blocks, consumed, structured=False):
    """blocks: what arrived, e.g. [{"type": "text"}, {"type": "tool_use"}].
    consumed: True when any of it was shown to a person or acted on.
    Returns (action, blocks to keep): ("resend", []) or ("continue", [the text blocks])."""
    if structured or not consumed:
        return ____
    keep = [b for b in blocks if ____]                    # only text can be continued
    if not keep:
        return ("resend", [])
    return ____

print(after_stream_failure([{"type": "text"}], consumed=False))
print(after_stream_failure([{"type": "text"}, {"type": "tool_use"}], consumed=True))
print(after_stream_failure([{"type": "text"}], consumed=True, structured=True))
</script>
<script type="text/x-python" data-part="solution">
def after_stream_failure(blocks, consumed, structured=False):
    """blocks: what arrived, e.g. [{"type": "text"}, {"type": "tool_use"}].
    consumed: True when any of it was shown to a person or acted on.
    Returns (action, blocks to keep): ("resend", []) or ("continue", [the text blocks])."""
    if structured or not consumed:
        return ("resend", [])
    keep = [b for b in blocks if b["type"] == "text"]     # only text can be continued
    if not keep:
        return ("resend", [])
    return ("continue", keep)

print(after_stream_failure([{"type": "text"}], consumed=False))
print(after_stream_failure([{"type": "text"}, {"type": "tool_use"}], consumed=True))
print(after_stream_failure([{"type": "text"}], consumed=True, structured=True))
</script>
<script type="text/x-python" data-part="check">
_t, _u, _k = {"type": "text"}, {"type": "tool_use"}, {"type": "thinking"}
assert after_stream_failure([_t], False) == ("resend", []), "Nobody saw the partial reply, so the answer is (\"resend\", []): start again and keep nothing."
assert after_stream_failure([_t], True, structured=True) == ("resend", []), "Half a structured reply is not continued: (\"resend\", [])."
_got = after_stream_failure([_t, _u], True)
assert _got[0] == "continue", f"A person has read the text, so the action is \"continue\". You returned {_got[0]!r}."
assert _got[1] == [_t], f"Keep only the text block. Half a tool call cannot be resumed. You kept {_got[1]}. The filter is b[\"type\"] == \"text\"."
assert after_stream_failure([_k], True) == ("resend", []), "Only half a thinking block arrived. There is no text to continue from, so: (\"resend\", [])."
assert after_stream_failure([_t, _t], True) == ("continue", [_t, _t]), "Two text blocks, both read: continue, keeping both."
</script>
<div data-hint>The first gap and the last are tuples: <code>("resend", [])</code> and <code>("continue", keep)</code>.</div>
</py-cell>

### Three 200s that a retry does not fix

**A refusal.** Anthropic: "The HTTP status is still 200, so error handlers and automatic retries don't catch it." And: "The same model usually declines the same request again." The documented path is a different model, which is a fallback and belongs to module 12. Count refusals on their own: "Error rates don't include them."

**A cut-off reply.** The [[stop reason|stop-reason]] is `max_tokens`. The same request under the same cap is cut again. Raise the cap, ask for less, or continue the reply. Each of those is a different request, decided by code that knows the task.

**A wrong answer.** It is a finished 200. Sending the same request again draws another sample, which may be right or wrong, and you have no way to tell which without a check. With a check, a retry becomes useful, and it is a different kind of retry: the next request carries the error. The second card above is a team doing that at scale. [Structured output](#/l/8-building/structured-output) builds validate-and-retry for one reply.

All three share the attempt limit and the deadline with the transport retries. Three attempts for overloads times three for validation is experiment 2 again.

### Idempotency, in full

An operation is [[idempotent]] when doing it twice leaves the same result as doing it once. A model request is not, in two ways: a repeat can be billed again, and can return a different reply.

The server-side cure is an idempotency key: the client names the operation, and the server answers a repeat from memory. The first card above is the classic description. Here is what the model vendors document, as read on 25 December 2026.

| | What we found |
|---|---|
| Anthropic, create a message | No idempotency key in the reference page |
| OpenAI, create a response | No idempotency key in the reference page or the API overview |
| OpenAI, Agents API | "The API supports `Idempotency-Key` for messages in an existing session." For creating a session, "neither an explicit header nor `idempotencyKey` in the Node SDK guarantees a single session." |
| OpenAI, `X-Client-Request-Id` | An id you choose, so that support can "look up whether OpenAI received the request and when". The page describes no effect on duplicates |
| Anthropic, Go SDK | For some create methods it retries only after a 429 or a failure to connect, "To avoid duplicate resources" |

So for message requests the duplicate is yours to prevent. Build it. The job for ticket 17 from Code along is delivered twice to a worker that calls the simulated server. Fill the two gaps so that the work is done once.

<py-cell id="s4-key" title="Exercise · key_for and run_job" uses="fault_server">
<script type="text/x-python" data-part="starter">
DONE, NOTES = {}, []          # in production: a table, written in one transaction with the note

def key_for(job):
    # The same for a second delivery of this job. Different for another ticket or another prompt version.
    return ____

def run_job(job, server, clock, rng):
    key = key_for(job)
    if ____:                                              # this work is already done
        return DONE[key]
    result = call_with_retries(server, {"input_tokens": 400, "reply_tokens": 100}, clock, rng)
    if result["verdict"] != "use":
        return None                                       # nothing saved, so a later delivery may try again
    NOTES.append((job["ticket"], result["outcome"]["text"]))
    DONE[key] = result["outcome"]["text"]
    return DONE[key]

clock = Clock()
server = FakeServer(clock)                                # SIMULATED
for delivery in (1, 2):                                   # the queue delivers the same job twice
    run_job({"ticket": 17, "prompt_version": "v3", "delivery": delivery}, server, clock, Rng(1))
print(len(NOTES), "note(s) saved,", server.requests, "model request(s)")
</script>
<script type="text/x-python" data-part="solution">
DONE, NOTES = {}, []          # in production: a table, written in one transaction with the note

def key_for(job):
    # The same for a second delivery of this job. Different for another ticket or another prompt version.
    return ("summary", job["ticket"], job["prompt_version"])

def run_job(job, server, clock, rng):
    key = key_for(job)
    if key in DONE:                                       # this work is already done
        return DONE[key]
    result = call_with_retries(server, {"input_tokens": 400, "reply_tokens": 100}, clock, rng)
    if result["verdict"] != "use":
        return None                                       # nothing saved, so a later delivery may try again
    NOTES.append((job["ticket"], result["outcome"]["text"]))
    DONE[key] = result["outcome"]["text"]
    return DONE[key]

clock = Clock()
server = FakeServer(clock)                                # SIMULATED
for delivery in (1, 2):                                   # the queue delivers the same job twice
    run_job({"ticket": 17, "prompt_version": "v3", "delivery": delivery}, server, clock, Rng(1))
print(len(NOTES), "note(s) saved,", server.requests, "model request(s)")
</script>
<script type="text/x-python" data-part="check">
_a = {"ticket": 17, "prompt_version": "v3", "delivery": 1}
_b = {"ticket": 17, "prompt_version": "v3", "delivery": 2}
try:
    hash(key_for(_a))
except TypeError:
    raise AssertionError("The key must be usable as a dictionary key. A list or a dictionary is not. Return a tuple or a string, such as (\"summary\", job[\"ticket\"], job[\"prompt_version\"]).")
assert key_for(_a) == key_for(_b), "The two deliveries of the same job got different keys, so the work runs twice. Leave `delivery` out of the key: a key says what the work is, never which attempt this is."
assert key_for(_a) != key_for({"ticket": 18, "prompt_version": "v3", "delivery": 1}), "Ticket 17 and ticket 18 got the same key, so ticket 18 would be given ticket 17's summary. Put job[\"ticket\"] in the key."
assert key_for(_a) != key_for({"ticket": 17, "prompt_version": "v4", "delivery": 1}), "The same ticket under prompt version v4 got the same key as under v3, so a new prompt would never produce a new summary. Put job[\"prompt_version\"] in the key."
DONE.clear(); NOTES.clear()
_c = Clock(); _s = FakeServer(_c)
_first = run_job(_a, _s, _c, Rng(1))
_second = run_job(_b, _s, _c, Rng(1))
assert len(NOTES) == 1, f"The job was delivered twice and {len(NOTES)} notes were saved. The second gap should test whether the key is already in DONE: `key in DONE`."
assert _s.requests == 1, f"The second delivery sent another request to the model ({_s.requests} in all). Return the stored result before calling the model."
assert _second == _first and _first, "The second delivery should return the same text as the first."
try:
    run_job({"ticket": 18, "prompt_version": "v3", "delivery": 1}, _s, _c, Rng(1))
except KeyError:
    raise AssertionError("After ticket 17 was done, a job for ticket 18 raised KeyError. Your test said \"already done\" for a key that is not stored. Ask about this key, not about the whole table: `key in DONE`.")
assert len(NOTES) == 2 and _s.requests == 2, f"After ticket 17 was done, a job for ticket 18 must still call the model and save its own note. Notes saved: {len(NOTES)}. Model requests: {_s.requests}. The second gap is `key in DONE`."
DONE.clear(); NOTES.clear()
_c = Clock(); _s = FakeServer(_c, faults=["bad_request", "ok"])
assert run_job(_a, _s, _c, Rng(1)) is None and run_job(_b, _s, _c, Rng(1)), "A job that failed must not be remembered as done: the second delivery should run and succeed. Did you change a line outside the gaps?"
</script>
<div data-hint>A tuple works as a key: <code>("summary", job["ticket"], job["prompt_version"])</code>.</div>
<div data-hint>If you see <code>TypeError: unhashable type</code>: a list or the whole job cannot be a dictionary key. Return a tuple or a string.</div>
<div data-hint>If you see <code>KeyError</code>: the test in the second gap was true for a key that is not stored yet, so the line under it found nothing. It must be true only when this key is already in <code>DONE</code>.</div>
<div data-hint>The second gap is <code>key in DONE</code>.</div>
</py-cell>

With the key, the two deliveries save 1 note from 1 model request. Without it they save 2 notes from 2 requests. The full script runs both. The same idea for tools the model calls is built in [Tool calling](#/l/8-building/tool-calling).

Rules for the key:

- **Build it from the work.** The ticket, the action, the prompt version. Never from the attempt, the delivery or the clock.
- **Do not build it from the model's ids.** A second request returns a new reply with new ids.
- **Include what should change the result.** A new prompt version or a new model should be a new key. A cached result is a decision that the old answer is still good enough.
- **Store the key with the effect, in one transaction.** A dictionary is forgotten on a restart. A key saved before the effect blocks a retry after a crash. A key saved after it allows a duplicate.
- **Decide how long a key lives.** OpenAI's session key has a 24-hour window. Yours needs a number too.

One gap remains. Your worker can die after the model replied and before anything was saved. The reply is lost and paid for, and the next delivery pays again. No key on your side closes that. A vendor-side key would.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| A long job never finishes and the bill is high | The timeout is shorter than the reply, and each retry starts again | Compare the timeout with `max_tokens` ÷ the speed you see. Look for attempts that all end at the same number of seconds |
| A 429 that never clears | A spend cap, not a rate limit | Read the error code. Look for a missing `retry-after` |
| The vendor recovers and your traffic knocks it over again | Retries without jitter, or retries in several layers | Plot requests per second through the incident. Spikes at 1, 2 and 4 seconds are backoff without jitter |
| Nine requests in the log for one job | Your loop wraps an SDK that retries | Log an attempt number and an operation id on every request. Set one layer's retries to zero |
| The error rate is fine and users see no answers | Refusals and cut-off replies are 200s | Count stop reasons, separately from errors |
| A 429 while far below the limit | A ramp limit, or a burst inside one second | Read the error code. Spread the job's start |
| Rate limit errors only on large documents | The input token limit, not the request limit | Read which limit the error names. Log input tokens per request |
| The caller timed out and the retry loop is still running | An attempt limit with no deadline | Pass a deadline down, and check it before every wait |
| Two notes for one ticket | A job delivered twice, with no key or a key that includes the attempt | Print the key for two deliveries of one job |
| Half an answer on screen, then a different second half | A stream was replayed after output was shown | Continue from the partial text, or show the failure |

### In production

- **One owner for retries.** Usually the SDK for a single call, and your worker for a job. Never both without counting the product.
- **Log every attempt.** An operation id that is the same across attempts, the attempt number, the status, the error code, the request id, the wait you chose and why. Without the attempt number you cannot tell 300 jobs from 100 jobs sent three times.
- **Watch four numbers.** Attempts per call, the share of calls that give up, the share that end in each stop reason, and time spent waiting. A rise in the first is the earliest sign of trouble at the vendor.
- **Decide what the user sees when you give up.** A retry loop only delays that decision.
- **Move work that can wait.** Anthropic's errors page suggests "the streaming Messages API or Message Batches API for long-running requests, especially those over 10 minutes." A [[batch API|batch-api]] takes many requests at once and returns the results later, so no connection is held open while the model writes.
- **Test the wrapper against faults.** You just did. Keep the simulated server in your tests. [Testing code that calls a model](#/l/8-building/testing-code-that-calls-a-model) will build on it.
- **Know where retries stop helping.** A limit on how many retries a whole client may make, a circuit breaker and a second provider are planned for [Rate limits, timeouts and retries](#/l/12-production/rate-limits-and-timeouts) and [Provider outages and fallbacks](#/l/12-production/fallbacks-and-outages).

### Harder exercises

1. In the box in Play, set the server down for the first 5 seconds, with 5 attempts. Compare no jitter with full jitter. Then explain the no-jitter number by hand, as in experiment 1.
2. Change `wait_before` so that a `retry-after` is obeyed and a random extra of up to one second is added. Is the header still obeyed? Write the check that proves it.
3. Add a `retry-after-ms` header to your `wait_before`, read before `retry-after`, as OpenAI's guide describes.
4. `call_with_retries` retries a timeout like any other failure. Change it so that a timeout is retried only when the attempt's timeout was cut short by the deadline, and otherwise returns `"stop"` with a message that says the timeout is shorter than the reply. Run the 6,000-token report through it with a deadline of 400 seconds.
5. Write `should_send(request, remaining_input_tokens)`, which refuses to send a request that the response headers say cannot fit. Which header would you read at Anthropic? What is wrong with trusting it when ten workers share one key?
6. In the exercise with `key_for` and `run_job`, the worker dies after the model replied and before `DONE` was written. Count the bills for two deliveries. Then design the smallest change that turns two bills into one, and say what it costs you.
7. Run cell `d2-jitters` with seeds 1 to 20 for each strategy and report the range of clients answered, not one number. Does the order of the strategies ever change?

### Interview questions

**A call to a model times out. Do you retry?**
First ask why it timed out. If the reply is long, the same request times out again, and each attempt may be billed. Check the timeout against the output cap, stream so that a slow reply and a dead connection look different, and retry only inside a deadline and an attempt limit.

**Which errors from a model API do you retry?**
A rate limit, after the time in `retry-after`. An overload, a 500, a dropped connection. Not a 400, 401, 403 or 404, not a spend cap, and not when the server sends `x-should-retry: false`. A refusal and a cut-off reply are 200s and are handled by other code.

**Why add randomness to a backoff?**
Clients that fail together compute the same waits and return together, so the server sees spikes with idle time between them. A random wait under the same ceiling spreads the same requests out. In this lesson's simulation the tallest burst of retries fell from 80 to 15 and more clients were answered within the same three attempts.

**Your service makes three attempts and uses the vendor's SDK. How many requests can one user action cause?**
Nine, if the SDK keeps its default of two retries. Layers multiply. Retry in one layer and turn the other off.

**How do rate limits for a model API differ from ordinary ones?**
They count tokens as well as requests, input and output separately at Anthropic, so one large request can use what many small ones would. Anthropic's refill continuously, so a burst fails inside a legal minute. And a fast rise in traffic can be refused while under every limit.

**How do you make a model call idempotent?**
You cannot make the call itself idempotent: we found no idempotency key documented for message requests, a repeat can be billed again, and it can answer differently. You make the work around it idempotent. Name the work from its inputs, store the result under that name in the same transaction as its effect, and check the name before calling.

**The model returns a well-formed answer that is wrong. Does a retry help?**
Not a blind one. The response carries no sign of the mistake, so the retry loop never fires. With a check on the content you can retry with the error in the next request, inside the same attempt limit. Without a check, a second sample is a second guess.

**A reply fails halfway through a stream. What now?**
It depends on who has seen it. If nobody has, send the request again. If a person has read part of it, do not replay it: continue from the text that arrived, or show the failure. Half a tool call or half a structured reply is discarded.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="use, retry, stop, handle">

Name the four piles an outcome can go in, and give one example of each.

<div slot="answer">

**Use**: a 200 whose stop reason says it finished. **Retry**: a rate limit, an overload, a 500, a dropped connection or a timeout. **Stop**: a 400 or 401, a spend cap, or `x-should-retry: false`. **Handle**: a 200 with a refusal, a cut-off reply, or an error inside the stream.

</div>
</recall-q>
<recall-q id="r2">

100 clients fail together and retry with waits of exactly 1 second, then 2 seconds. The server takes 20 at a time. How many are answered in three attempts, and what one change spreads the load?

<div slot="answer">

60: 20 at 0 seconds, 20 at 1 second, 20 at 3 seconds. Jitter: each client waits a random time from zero up to the same ceiling. In the simulation, full jitter answered 73 and cut the tallest burst of retries from 80 to 15.

</div>
</recall-q>
<recall-q id="r3">

A reply needs 120 seconds and your timeout is 60. What happens with two retries, and what are two fixes?

<div slot="answer">

Three requests, no answer, three minutes: a retry sends the same request, which needs the same 120 seconds. Fixes: set the timeout from the longest reply you allow, or stream and time the gaps between chunks. A deadline for the whole operation does not get you the answer, but it limits the waste: with a deadline of 60 seconds or less, the loop stops after the first attempt.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="aws-backoff-and-jitter,aws-builders-timeouts-retries,aws-backoff-simulator,anthropic-api-errors,anthropic-handle-errors,anthropic-rate-limits,openai-error-codes,openai-rate-limits,anthropic-refusals-fallback,anthropic-api-billing-help,stripe-idempotency-post"></res-list>
