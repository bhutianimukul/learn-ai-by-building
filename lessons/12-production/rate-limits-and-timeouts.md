---
id: 12-production/rate-limits-and-timeouts
title: Rate limits, timeouts and retry budgets
build: A limiter that many workers share, with one bucket for requests and one for tokens, a deadline passed down a chain of calls, and a budget that caps retries for the whole service.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["rate-limits", "api-request"]
widget: rate-limits-and-timeouts
sources:
  - Google SRE Book, ch. 21, Handling Overload | https://sre.google/sre-book/handling-overload/ | opened 2026-12-26
  - Google SRE Book, ch. 22, Addressing Cascading Failures | https://sre.google/sre-book/addressing-cascading-failures/ | opened 2026-12-26
  - Anthropic, Rate limits | https://platform.claude.com/docs/en/api/rate-limits | opened 2026-12-26
  - OpenAI, Rate limits | https://developers.openai.com/api/docs/guides/rate-limits | opened 2026-12-26
  - gRPC, Deadlines | https://grpc.io/docs/guides/deadlines/ | opened 2026-12-26
---

[Errors, timeouts and retries](#/l/8-building/errors-and-retries) built one careful client: it waits, backs off with a random part, and stops at a deadline. In production you run many of those clients at once, and they share one limit. Each can behave well while the group does not. In this lesson you build the three things that belong to the whole service: a limiter that every worker asks, a [[deadline]] that travels with the request, and a [[retry budget|retry-budget]].

### What runs on this page

- **Everything is a simulation with a virtual clock.** Time is a number that our code moves. No model runs, no request is sent, and no vendor was tested.
- **The limits, sizes and speeds are ours**, chosen so that you can check them by hand.
- **What real vendors do** is quoted from their pages, read on 26 December 2026.

| Part of the simulation | Value |
|---|---|
| The provider's limit, for all workers together | 60 requests and 60,000 tokens a minute |
| How much can be saved up | 10 seconds' worth: 10 requests and 10,000 tokens |
| A small job, a big job | 500 tokens, 4,000 tokens |
| A reply | takes 2 seconds |
| After a 429 (the status code for "over the limit") | the worker waits as long as the server says, plus a random part of a second. After 3 tries the job is given up |

## Predict

Your limit is 60 requests and 60,000 tokens a minute. Every request you send holds 4,000 tokens.

<predict-q id="p-steady" kind="number" answer="15">

How many requests a minute can you send, minute after minute?

<div slot="reveal">

**15.** 60,000 ÷ 4,000 = 15. You are at a quarter of the request limit and at all of the token limit.

There are two limits, and the one you reach first is the one you have. Which one it is depends on the size of your requests, so it can change during the day: a feature that sends long documents can use up the allowance of a feature that sends short questions, which then has to wait or gets refused, although it sends few tokens.

</div>
</predict-q>

## Play

Sixty jobs wait in one list, and a pool of workers empties it. One job in five is big. Things to try:

1. Read the four numbers for ten workers with **no limiter**. Then lower the workers to 1.
2. Go back to 10 and try the other three limiters. Which one answers all 60?
3. Choose **one each, a share** and set the big jobs to **none**. What changed, and why?

<limit-lab id="lab"></limit-lab>

The player shows the provider's side of the same run: its two buckets, and the first request it turns away.

<flow-player flow="two-buckets" input-from="#lab" title="Two buckets, one organisation"></flow-player>

## The idea

<catch-up id="rate-limits">

In this lesson: the allowance refills at 1 request and 1,000 tokens every second, and stops filling at 10 requests and 10,000 tokens.

</catch-up>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Ten workers each keep to the limit. Together they send ten times the limit, because the provider counts the organisation and not the worker.">
  <text x="14" y="32" font-size="20">worker 1: under the limit</text>
  <text x="14" y="62" font-size="20">worker 2: under the limit</text>
  <text x="14" y="92" font-size="20">…</text>
  <text x="14" y="122" font-size="20">worker 10: under the limit</text>
  <path class="ink" d="M14 138 L250 138"/>
  <text x="14" y="168" font-size="20">together: 10 × the limit</text>
  <path class="ink hl" d="M12 178 Q110 185 224 177"/>
  <text x="14" y="212" font-size="16" class="soft">the provider counts the</text>
  <text x="14" y="232" font-size="16" class="soft">organisation, not the worker</text>
</svg>
</figure>

One client can only react. It learns that the limit is used up when a 429 arrives, and by then the request is wasted. Three questions need an answer that no single request can give.

**May I send now?** Ask before sending. A [[token bucket|token-bucket]] holds an allowance that refills steadily, and each request takes its size out. The provider keeps one for you and refuses when it is empty. Keep a copy on your side, shared by all workers, and wait when it is empty. The wait is short and known:

$$\text{wait} = \frac{\text{what you need} - \text{what is there}}{\text{refill per second}}$$

Need 4,000 tokens, 2,000 are there, 1,000 come in every second: wait 2 seconds. With two buckets, wait for the slower one.

**Is anybody still waiting for this?** A [[timeout]] bounds one call. A user's patience bounds all of them together. Say a user waits 10 seconds and the first call takes 8. The next call has 2 seconds, whatever its own timeout says.

<predict-q id="p-left" kind="number" answer="19">

Google's SRE book gives this example. Server A sets a deadline of 30 seconds. It works for 7 seconds and calls server B. B works for 4 seconds and calls server C. How many seconds does C have?

<div slot="reveal">

**19.** 30 − 7 − 4. The book calls this deadline propagation: the calls made for one request "will all have the same absolute deadline". C does not choose a timeout. It is told what is left.

</div>
</predict-q>

**Can the provider take another retry?** A retry helps when one request in fifty fails. When all of them fail, three attempts per call send three times the traffic to a service that is already down. A retry budget looks at the whole service: retries may be at most, say, 10 in every 100 calls. Below that they are free. Above it, the call fails at once.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="Three questions and who answers them. May I send now: the shared limiter. Is anybody still waiting: the deadline. Can they take another retry: the retry budget.">
  <text x="12" y="34" font-size="20">may I send now?</text>
  <path class="ink" d="M196 28 L236 28 M226 21 L238 28 L226 35"/>
  <text x="250" y="34" font-size="20">the shared limiter</text>
  <text x="12" y="80" font-size="20">is anybody waiting?</text>
  <path class="ink" d="M196 74 L236 74 M226 67 L238 74 L226 81"/>
  <text x="250" y="80" font-size="20">the deadline</text>
  <text x="12" y="126" font-size="20">one more retry?</text>
  <path class="ink" d="M196 120 L236 120 M226 113 L238 120 L226 127"/>
  <text x="250" y="126" font-size="20">the retry budget</text>
  <path class="ink hl" d="M248 136 Q320 143 392 135"/>
  <text x="12" y="160" font-size="16" class="soft">none of the three can be answered by one request alone</text>
</svg>
</figure>

You know all three from ordinary services: a connection pool, a request context with a deadline, back-pressure on a queue. The new part is the second bucket. One request to a model can be a hundred times the size of another, so counting requests is not enough.

## Code along

Four steps. Replace each `____` and press **Run**. The clock is virtual, so nothing really waits.

### Step 1: a bucket

`refill` brings the level up to date, `wait` says how long until an amount is there, and `take` pays.

<py-cell id="s1-bucket" title="Step 1 · a bucket that refills" uses="rate_pool">
<script type="text/x-python" data-part="starter">
class Bucket:
    def __init__(self, rate, size):
        self.rate, self.size = rate, size          # refill per second, and the most it can hold
        self.level, self.at = size, 0.0            # it starts full, at 0 seconds

    def refill(self, now):
        # what came in since self.at. It can never hold more than self.size
        self.level = min(self.size, ____)
        self.at = now

    def wait(self, amount):
        # seconds until `amount` is there. Never less than 0
        return max(0.0, ____)

    def take(self, amount):
        self.level -= amount

tokens = Bucket(rate=1_000, size=10_000)
for now, amount in [(0, 4_000), (0, 4_000), (0, 4_000), (2, 4_000), (60, 4_000)]:
    tokens.refill(now)
    wait = tokens.wait(amount)
    print(f"at {now:>2} s it holds {tokens.level:>8,.0f}. A request of {amount:,}:", "go" if wait == 0 else f"wait {wait:g} s")
    if wait == 0:
        tokens.take(amount)
</script>
<script type="text/x-python" data-part="solution">
class Bucket:
    def __init__(self, rate, size):
        self.rate, self.size = rate, size          # refill per second, and the most it can hold
        self.level, self.at = size, 0.0            # it starts full, at 0 seconds

    def refill(self, now):
        # what came in since self.at. It can never hold more than self.size
        self.level = min(self.size, self.level + self.rate * (now - self.at))
        self.at = now

    def wait(self, amount):
        # seconds until `amount` is there. Never less than 0
        return max(0.0, (amount - self.level) / self.rate)

    def take(self, amount):
        self.level -= amount

tokens = Bucket(rate=1_000, size=10_000)
for now, amount in [(0, 4_000), (0, 4_000), (0, 4_000), (2, 4_000), (60, 4_000)]:
    tokens.refill(now)
    wait = tokens.wait(amount)
    print(f"at {now:>2} s it holds {tokens.level:>8,.0f}. A request of {amount:,}:", "go" if wait == 0 else f"wait {wait:g} s")
    if wait == 0:
        tokens.take(amount)
</script>
<script type="text/x-python" data-part="check">
_b = Bucket(100, 1_000)
_b.take(1_000)
_b.refill(3)
assert _b.level != 100 * 3 + 1_000, "The level started from the full size again. Add to what is there: self.level."
assert abs(_b.level - 300) < 1e-9, f"An empty bucket that refills 100 a second holds 300 after 3 seconds. Yours holds {_b.level}. Add rate × seconds passed to the level that was there."
_b.refill(5)
assert abs(_b.level - 500) < 1e-9, f"Two seconds later it holds 500. Yours holds {_b.level}. Count only the seconds since the last refill: now - self.at, not now."
assert abs(_b.wait(900) - 4) < 1e-9, f"It holds 500, you need 900, and 100 come in every second: wait 4 seconds. Yours says {_b.wait(900)}. Divide what is missing by the rate."
assert _b.wait(200) == 0, "When enough is there, the wait is 0."
_b.refill(500)
assert _b.level == 1_000, "A bucket never holds more than its size, however long it stands. Keep the min."
</script>
<div data-hint>Seconds passed: <code>now - self.at</code>. What came in: that times <code>self.rate</code>. Add it to <code>self.level</code>.</div>
<div data-hint>Missing: <code>amount - self.level</code>. Divided by <code>self.rate</code> it is a number of seconds.</div>
</py-cell>

The third request finds 2,000 and has to wait 2 seconds. The last one comes after 58 quiet seconds, and the bucket holds 10,000, not 60,000: an unused allowance is not saved up beyond the bucket's size.

### Step 2: two buckets, one line

A request must fit both limits. Requests also need an order. If small ones may go first whenever they fit, a big one can wait forever. So the limiter keeps one line, and `last` is the time at which the request in front leaves.

<py-cell id="s2-limiter" title="Step 2 · requests and tokens together" uses="rate_pool" needs="s1-bucket">
<script type="text/x-python" data-part="starter">
class Limiter:
    def __init__(self):
        self.requests = Bucket(rate=1, size=10)              # 60 a minute
        self.tokens = Bucket(rate=1_000, size=10_000)        # 60,000 a minute
        self.last = 0.0

    def send_at(self, tokens, now):
        """The time at which a request of this many tokens may leave."""
        t = max(now, self.last)                    # nobody overtakes the request in front
        self.requests.refill(t)
        self.tokens.refill(t)
        t += ____                                  # one request and `tokens` tokens: how long for BOTH?
        self.requests.refill(t)
        self.tokens.refill(t)
        self.requests.take(1)
        ____                                       # and pay from the other bucket
        self.last = t
        return t

for label, jobs in [("six big    ", [4_000] * 6), ("13 small   ", [500] * 13), ("big + small", [4_000, 4_000, 4_000, 500])]:
    limiter = Limiter()
    print(label, "leave at", *[f"{limiter.send_at(tokens, now=0):g}" for tokens in jobs])
</script>
<script type="text/x-python" data-part="solution">
class Limiter:
    def __init__(self):
        self.requests = Bucket(rate=1, size=10)              # 60 a minute
        self.tokens = Bucket(rate=1_000, size=10_000)        # 60,000 a minute
        self.last = 0.0

    def send_at(self, tokens, now):
        """The time at which a request of this many tokens may leave."""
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

for label, jobs in [("six big    ", [4_000] * 6), ("13 small   ", [500] * 13), ("big + small", [4_000, 4_000, 4_000, 500])]:
    limiter = Limiter()
    print(label, "leave at", *[f"{limiter.send_at(tokens, now=0):g}" for tokens in jobs])
</script>
<script type="text/x-python" data-part="check">
def _times(jobs):
    _l = Limiter()
    return [round(_l.send_at(_t, 0), 6) for _t in jobs]
_big = _times([4_000] * 6)
assert _big != [0] * 6, "Six requests of 4,000 tokens all left at 0 s: 24,000 tokens from a bucket of 10,000. The token bucket belongs in both gaps: wait for self.tokens.wait(tokens), then pay with self.tokens.take(tokens)."
assert _big == [0, 0, 2, 6, 10, 14], f"Six big requests should leave at 0, 0, 2, 6, 10 and 14 seconds. Yours leave at {_big}. The third finds 2,000 tokens and waits 2 s. After that each needs 4 seconds of refill."
_small = _times([500] * 13)
assert _small != [0] * 13, "Thirteen small requests all left at 0 s, and the limit allows ten at once. Ask the request bucket as well: self.requests.wait(1)."
assert _small == [0] * 10 + [1, 2, 3], f"Ten small requests can go at once and then one a second. Yours leave at {_small}."
_l = Limiter()
_l.requests.take(10); _l.tokens.take(10_000)
_t = _l.send_at(4_000, 0)
assert abs(_t - 5) > 1e-6, "You added the two waits. Both buckets refill at the same time, so wait for the slower one: max(...)."
assert abs(_t - 4) < 1e-6, f"With both buckets empty, one request needs 1 second and 4,000 tokens need 4. It leaves at 4 s. Yours leaves at {_t}."
</script>
<div data-hint>Each bucket can tell you its wait: <code>self.requests.wait(1)</code> and <code>self.tokens.wait(tokens)</code>. The buckets fill side by side.</div>
<div data-hint>The first gap is <code>max(self.requests.wait(1), self.tokens.wait(tokens))</code>. The second is <code>self.tokens.take(tokens)</code>.</div>
</py-cell>

Six big requests take 14 seconds, although the request limit would let all six go at once. In the last row the small request leaves at 2.5 seconds, right behind the big one it could have overtaken. That is the price of the line.

### Step 3: pass the deadline down

An assistant answers a question with three calls: search, rerank, write. Only the last one calls a model. The user waits 10 seconds. `deadline` is the moment they leave.

<py-cell id="s3-deadline" title="Step 3 · what is left, not what is usual" uses="rate_pool">
<script type="text/x-python" data-part="starter">
print(*CHAIN, sep="\n")                            # `usual` seconds, and the `limit` we would ever allow

def ask(takes, deadline, clock):
    """`takes` says how long each call really takes. Returns what happened, and the calls to the model."""
    model_calls = 0
    for call in CHAIN:
        left = ____                                # seconds until the user leaves
        if left < call["usual"]:
            return f"stopped before {call['name']}", model_calls
        timeout = ____                             # never more than the call's own limit, nor than what is left
        if call["name"] == "write":
            model_calls += 1
        clock.sleep(min(takes[call["name"]], timeout))
        if takes[call["name"]] > timeout:
            return f"{call['name']} timed out", model_calls
    return "answered", model_calls

print()
for label, takes in [("normal", {"search": 1, "rerank": 1, "write": 6}),
                     ("search stuck for 8 s", {"search": 8, "rerank": 1, "write": 6}),
                     ("slow writing", {"search": 1, "rerank": 1, "write": 9})]:
    clock = Clock()
    print(f"{label:<22}", *ask(takes, 10, clock), f"at {clock.now:g} s")
</script>
<script type="text/x-python" data-part="solution">
print(*CHAIN, sep="\n")                            # `usual` seconds, and the `limit` we would ever allow

def ask(takes, deadline, clock):
    """`takes` says how long each call really takes. Returns what happened, and the calls to the model."""
    model_calls = 0
    for call in CHAIN:
        left = deadline - clock.now                # seconds until the user leaves
        if left < call["usual"]:
            return f"stopped before {call['name']}", model_calls
        timeout = min(call["limit"], left)         # never more than the call's own limit, nor than what is left
        if call["name"] == "write":
            model_calls += 1
        clock.sleep(min(takes[call["name"]], timeout))
        if takes[call["name"]] > timeout:
            return f"{call['name']} timed out", model_calls
    return "answered", model_calls

print()
for label, takes in [("normal", {"search": 1, "rerank": 1, "write": 6}),
                     ("search stuck for 8 s", {"search": 8, "rerank": 1, "write": 6}),
                     ("slow writing", {"search": 1, "rerank": 1, "write": 9})]:
    clock = Clock()
    print(f"{label:<22}", *ask(takes, 10, clock), f"at {clock.now:g} s")
</script>
<script type="text/x-python" data-part="check">
def _run(takes, deadline=10, start=0.0):
    _c = Clock()
    _c.now = start
    return ask(takes, deadline, _c), _c.now
_ok = {"search": 1, "rerank": 1, "write": 6}
_r, _t = _run({"search": 8, "rerank": 1, "write": 6})
assert _r != ("answered", 1), "With the search stuck for 8 seconds you still answered, at 15 s. The user left at 10. `left` must shrink as the clock moves: deadline - clock.now."
assert _r == ("stopped before write", 0) and _t == 9, f"With the search stuck, 1 second is left before writing, which usually takes 6. Expected ('stopped before write', 0) at 9 s. Yours: {_r} at {_t} s."
_r, _t = _run({"search": 1, "rerank": 1, "write": 9})
assert _t <= 10, f"Slow writing ran until {_t} s, after the user left at 10. The timeout must be the smaller of the two: min(call['limit'], left)."
assert _r == ("write timed out", 1) and _t == 10, f"Slow writing should be cut off at 10 s, after one model call. Yours: {_r} at {_t} s."
_r, _t = _run({"search": 60, "rerank": 1, "write": 6}, deadline=100)
assert _t == 20, f"With a deadline of 100 s, a search that hangs should be cut off at its own limit of 20 s. Yours waited until {_t} s. Use min(call['limit'], left), not left alone."
_r, _t = _run(_ok, deadline=1_010, start=1_000.0)
assert _r == ("answered", 1), f"A normal question that starts at 1,000 s with a deadline of 1,010 s should be answered. Yours: {_r}. The deadline is a moment on the clock: subtract clock.now."
</script>
<div data-hint>The deadline is a moment. Now is <code>clock.now</code>. What is left is the difference.</div>
<div data-hint><code>min(call["limit"], left)</code>: the call's own limit protects you from a hung server, and <code>left</code> protects the user.</div>
</py-cell>

The stuck search is noticed at 9 seconds. One second is left, writing usually takes 6, so no model is called. The user gets an honest failure one second early, and nobody pays for an answer that arrives too late.

### Step 4: a budget for retries

The budget counts calls and retries for the whole service, not per call. `traffic` is supplied: it makes 1,000 calls with up to 3 attempts each and asks your budget before every retry.

<py-cell id="s4-budget" title="Step 4 · retries as a share of the calls" uses="rate_pool">
<script type="text/x-python" data-part="starter">
class RetryBudget:
    """Retries may be at most `percent` in 100 of the calls made so far."""

    def __init__(self, percent):
        self.percent, self.calls, self.retries = percent, 0, 0

    def new_call(self):
        self.calls += 1

    def may_retry(self):
        if ____:                                   # would ONE MORE retry be over the share?
            return False
        self.retries += 1
        return True

print("attempts that fail     no budget: sent, answered     budget 10%: sent, answered")
for fail_pct in (2, 20, 50, 100):
    (sent, answered), (sent_b, answered_b) = traffic(fail_pct), traffic(fail_pct, RetryBudget(10))
    print(f"{fail_pct:>3} in 100 {sent:>27,} {answered:>9,} {sent_b:>22,} {answered_b:>9,}")
</script>
<script type="text/x-python" data-part="solution">
class RetryBudget:
    """Retries may be at most `percent` in 100 of the calls made so far."""

    def __init__(self, percent):
        self.percent, self.calls, self.retries = percent, 0, 0

    def new_call(self):
        self.calls += 1

    def may_retry(self):
        if (self.retries + 1) * 100 > self.percent * self.calls:
            return False
        self.retries += 1
        return True

print("attempts that fail     no budget: sent, answered     budget 10%: sent, answered")
for fail_pct in (2, 20, 50, 100):
    (sent, answered), (sent_b, answered_b) = traffic(fail_pct), traffic(fail_pct, RetryBudget(10))
    print(f"{fail_pct:>3} in 100 {sent:>27,} {answered:>9,} {sent_b:>22,} {answered_b:>9,}")
</script>
<script type="text/x-python" data-part="check">
_b = RetryBudget(10)
for _ in range(100):
    _b.new_call()
_yes = sum(_b.may_retry() for _ in range(50))
assert _yes != 0, "100 calls were made and your budget refused every retry. Is the test the wrong way round? It should be true when the retry is NOT allowed."
assert _yes != 50, "Your budget never refused. After 100 calls at 10%, the eleventh retry must be refused."
assert _yes != 11, "Your budget let 11 retries through after 100 calls. Count the retry you are about to make: self.retries + 1."
assert _yes == 10, f"After 100 calls at 10% exactly 10 retries are allowed. Yours allowed {_yes}. Compare (self.retries + 1) * 100 with self.percent * self.calls."
_b.new_call()
assert not _b.may_retry(), "At 101 calls and 10 retries the next retry would be 11 in 101, over 10%. It should be refused."
_b2 = RetryBudget(50)
_b2.new_call(); _b2.new_call()
assert _b2.may_retry() and not _b2.may_retry(), "At 50% and 2 calls, one retry is allowed and the second is not. Use self.percent, not a fixed 10."
</script>
<div data-hint>If this retry goes ahead there will be <code>self.retries + 1</code> of them. The share allowed is <code>self.percent</code> in 100 of <code>self.calls</code>.</div>
<div data-hint><code>(self.retries + 1) * 100 > self.percent * self.calls</code>. Whole numbers avoid rounding surprises.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="An outage, 1,000 calls. With three attempts each the provider receives 3,000 requests. With a retry budget of 10 percent it receives 1,100.">
  <text x="12" y="28" font-size="18">everything fails, 1,000 calls</text>
  <text x="12" y="66" font-size="17">3 attempts</text>
  <path class="ink no" d="M116 60 L386 60"/>
  <text x="396" y="66" font-size="17">3,000</text>
  <text x="12" y="104" font-size="17">+ budget</text>
  <path class="ink hl" d="M116 98 L215 98"/>
  <text x="226" y="104" font-size="17">1,100</text>
  <text x="12" y="138" font-size="16" class="soft">answers: none, both times</text>
</svg>
</figure>

Read the first row and the last. When 2 attempts in 100 fail, the budget changes nothing. When everything fails, 3,000 requests become 1,100, and the answers are the same: none.

The middle rows are the price. With 20 in 100 failing, the budget loses 117 answers that more retries would have saved (991 against 874). You choose a budget for the day when retries cannot help.

A retry has to pass the deadline as well. Before you wait out a `retry-after`, add that wait to the time the call usually takes. If the sum is more than what is left, fail now, without waiting, even when the budget would allow the retry.

## Break it

<break-it id="b1">

**Experiment 1: give every worker its own limiter.** Ten workers. Each has the limiter you built, set correctly to 60 requests and 60,000 tokens a minute. Each obeys it.

<predict-q id="b1-p" kind="choice">

60 jobs. How many are answered?

- All 60, because every worker respects the limit
- About 50
- <span data-correct>About half</span>
- None

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · where the limiter lives" uses="rate_pool">
<script type="text/x-python" data-part="starter">
print("limiter   answered   given up   can never go   429s   last answer")
for mode in ("none", "each", "split", "shared"):     # none · one each, full limit · one each, a share · one for all
    r = run_pool(workers=10, mode=mode)
    print(f"{mode:<9} {r['done']:>8} {r['gave_up']:>10} {r['never']:>14} {r['refused']:>6} {r['seconds']:>10.0f} s")
</script>
</py-cell>

<div slot="why">

**29 of 60**, and 101 refusals. That is no better than no limiter at all (28 and 103). Each worker sees its own traffic, finds it small, and never waits. The provider adds them up.

**A share each** sends nothing over the limit and still fails. A tenth of a bucket holds 1,000 tokens, so a job of 4,000 can never go, in any of the ten. In Play you saw the same setting work when no job was big.

**One for all** answers all 60 with no refusal. The last answer comes at 64 seconds, later than in the other rows, because this row did all of the work: 72,000 tokens through a limit of 1,000 a second.

In an ordinary service you have met this as a connection pool set per process, times the number of processes. The comparison stops at size: a connection is one connection, and a request can be the whole bucket.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: let each call keep its own timeout.** The same chain as in step 3, for 100 questions. In some of them the search is stuck for 8 seconds. Every call has a sensible timeout of 20 seconds, and nobody passes the deadline on. No call ever times out.

<predict-q id="b2-p" kind="choice">

What does the dashboard of the writing model show for the questions whose user has already left?

- Timeouts
- Nothing, because the calls are cancelled
- <span data-correct>Ordinary successful calls</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · work for nobody" uses="rate_pool" needs="s3-deadline">
<script type="text/x-python" data-part="starter">
def own_timeouts(takes, deadline, clock):
    for call in CHAIN:
        clock.sleep(min(takes[call["name"]], call["limit"]))       # never looks at the deadline
    return ("answered" if clock.now <= deadline else "too late"), 1

for label, run in [("own timeouts", own_timeouts), ("one deadline", ask)]:
    results = [run(takes, 10, Clock()) for takes in questions()]
    in_time = sum(what == "answered" for what, _ in results)
    calls = sum(n for _, n in results)
    print(f"{label}: answered in time {in_time}, model calls {calls}, for nobody {calls - in_time}")
</script>
</py-cell>

<div slot="why">

**Ordinary successful calls: 21 of them.** Each finished 5 seconds after its user left. The model did its work, its latency was normal, and the tokens are on the bill. With one deadline the same 79 users are answered and the 21 calls are not made.

The deadline did not make anything faster. It moved the failure to where it costs least. The SRE book describes the worse case, an overloaded server: "servers spend resources handling requests that will exceed their deadlines on the client."

</div>
</break-it>

## In real models

What we expect to last:

- **A limit belongs to the organisation.** Pace the sum of your workers, not each one.
- **Count tokens as well as requests.** The one you reach first depends on what you send.
- **One deadline per user request**, set at the edge and handed down as time left.
- **Retries need two limits**: attempts per call, and a share of all calls.

<right-now checked="2026-12-26">

**What the two vendors say about sharing a limit.** <claim-tag kind="documented"></claim-tag>

| | Anthropic | OpenAI |
|---|---|---|
| Who shares a limit | "Limits are set at the organization level." You can set lower ones per workspace | "Model rate limits apply to organizations and projects." |
| Across models | Each row of its table has its own limits, and "Models in the same row share those limits" | "Some model families have shared rate limits." |
| What is counted | Requests, input tokens and output tokens per minute, each on its own | Requests and tokens |
| What is left, in the response | `anthropic-ratelimit-requests-remaining`, and the same for `input-tokens` and `output-tokens`, "rounded to the nearest thousand" for tokens | `x-ratelimit-remaining-requests` and `x-ratelimit-remaining-tokens` |
| How it refills | "the token bucket algorithm": capacity is "continuously replenished" | Reset headers per limit. The page says not to use them to schedule a retry |
| Growing too fast | A ramp limit. "increase it by at most one step per minute" | Code `slow_down`. A rule of thumb from 1 million input tokens a minute: "no more than 50% every 15 minutes" |

One example of the size of a limit: Anthropic's Start tier lists Claude Haiku 5.5 at 4,000 requests, 2,000,000 input tokens and 400,000 output tokens a minute. Divided out, the input limit comes first as soon as requests are longer than 500 uncached input tokens (our arithmetic).

OpenAI's page gives this lesson's first rule in one line: "Pace requests across workers so their combined usage stays within your request and token limits."

Sources: [Anthropic: rate limits](https://platform.claude.com/docs/en/api/rate-limits) · [OpenAI: rate limits](https://developers.openai.com/api/docs/guides/rate-limits)

</right-now>

**From Google's own systems.** The SRE book describes both retry limits as Google used them: "a per-request retry budget of up to three attempts", and a per-client budget where a request "will only be retried as long as this ratio is below 10%". With only the first, the traffic in the worst case grows to "somewhere just below 3X". With both, it grows "to just 1.1x in the general case". Your last row in step 4 is that calculation. The book is about ordinary services, not model APIs.

**What to do with this as an engineer**

1. Find every process that uses your key, including the batch job somebody runs on Fridays. They share one limit.
2. Put one limiter in front of them, set a little below the provider's limit.
3. Set the deadline where the user's request enters. Send "time left" with every call.
4. Turn off retries in every layer but one, and give that one a budget.
5. Alert on the time spent waiting in your own limiter. It rises before the first 429.

## Go deeper

### Where the shared bucket lives

Inside one process the limiter is an object behind a lock. Across processes it has to live somewhere that all of them can reach, usually a small store such as Redis. Three details decide whether it works.

- **Read, compute and write must be one step.** Two workers that both read "4,000 left" and both take 4,000 have sent double. Run the whole of `send_at` as one atomic operation in the store.
- **Use the store's clock.** Workers' clocks differ, and `refill` multiplies the difference by the rate.
- **Decide what happens when the store is down.** If you send without a limiter, you are back in the first row of experiment 1. A fair share each is safer, as long as a share can still hold your largest request.

A cheaper design is to lease. A worker takes one second's worth of allowance from the store and spends it locally. That is fewer calls to the store, and some allowance sits unused in idle workers.

You could skip all this and put one service in front of every model call. That is [a gateway](#/l/12-production/a-model-gateway), planned later in this module.

### You must reserve before you know

The input can be counted or estimated before you send. The output cannot. So a limiter for output tokens reserves the most the reply could take, its [[max_tokens|max-output-tokens]], and corrects the bucket when the reply is there. Anthropic's page describes the same two steps for input: usage is "estimated at the beginning of each request, and the estimate is adjusted during the request to reflect the actual number of input tokens used."

Forty requests each reserve 2,000 output tokens and write 500. `last_leaves` is supplied: it calls your `settle` when each reply ends.

<py-cell id="d1-settle" title="Exercise · reserve, then settle" uses="rate_pool">
<script type="text/x-python" data-part="starter">
def settle(bucket, reserved, used):
    """The reply is there. Correct the bucket, which was charged `reserved`. It never holds more than its size."""
    bucket.level = ____

print("never settled: the last request leaves at", last_leaves(lambda *_: None), "s")
print("settled:       the last request leaves at", last_leaves(settle), "s")
</script>
<script type="text/x-python" data-part="solution">
def settle(bucket, reserved, used):
    """The reply is there. Correct the bucket, which was charged `reserved`. It never holds more than its size."""
    bucket.level = min(bucket.size, bucket.level + reserved - used)

print("never settled: the last request leaves at", last_leaves(lambda *_: None), "s")
print("settled:       the last request leaves at", last_leaves(settle), "s")
</script>
<script type="text/x-python" data-part="check">
def _after(level, reserved, used):
    _b = Bucket(1_000, 10_000)
    _b.level = level
    settle(_b, reserved, used)
    return _b.level
_x = _after(3_000, 2_000, 500)
assert _x != 5_000, "You gave everything back. The reply did use 500 tokens: give back reserved - used."
assert _x != 2_500, "You charged the 500 a second time. The bucket has already paid 2,000 for this request, so 1,500 must come back."
assert _x == 4_500, f"The bucket held 3,000 after paying 2,000 for a reply that used 500. It should hold 4,500 now. Yours holds {_x}."
assert _after(9_500, 2_000, 500) == 10_000, "The bucket went over its size. It can have refilled while the reply was written, so keep min(bucket.size, ...)."
assert _after(1_000, 500, 2_000) == -500, "The guess was 500 and the reply used 2,000. The bucket owes 1,500 more, and may go below zero. Do not stop at 0: the debt is real."
</script>
<div data-hint>The difference between what was charged and what was used is <code>reserved - used</code>. It can be negative.</div>
</py-cell>

70 seconds without settling, 17.5 with it, for the same forty replies. A cap set four times too high costs you three quarters of your own allowance if nobody gives it back.

Vendors count this differently. The earlier lesson has [the two quotes](#/l/8-building/errors-and-retries~limits-that-count-tokens): at Anthropic a high `max_tokens` has "no rate limit downside", and OpenAI says a limit that is too high "can cause rate limit errors".

### Refusing at home

A limiter needs to know the limit. Sometimes you do not: the provider is overloaded and accepts less than it promised. Google's clients handle that without being told. Each counts, over the last two minutes, how many requests its application wanted to send and how many the server accepted. The chance of refusing a new request locally, without sending it, is

$$\max\left(0,\ \frac{\text{requests} - K \times \text{accepts}}{\text{requests} + 1}\right)$$

With K = 2, nothing is refused until the server turns away more than half. The + 1 keeps the chance below 1, so a few requests always get through and notice the recovery.

<py-cell id="d2-throttle" title="Exercise · how much to refuse at home" uses="rate_pool">
<script type="text/x-python" data-part="starter">
def refuse_at_home(requests, accepts, k=2):
    """The chance, from 0 up to 1, that a new request is not sent at all."""
    return ____

for accepts in (100, 50, 20, 0):
    print(f"100 wanted, {accepts:>3} accepted: refuse {refuse_at_home(100, accepts):.0%}")
</script>
<script type="text/x-python" data-part="solution">
def refuse_at_home(requests, accepts, k=2):
    """The chance, from 0 up to 1, that a new request is not sent at all."""
    return max(0, (requests - k * accepts) / (requests + 1))

for accepts in (100, 50, 20, 0):
    print(f"100 wanted, {accepts:>3} accepted: refuse {refuse_at_home(100, accepts):.0%}")
</script>
<script type="text/x-python" data-part="check">
try:
    _none = refuse_at_home(0, 0)
except ZeroDivisionError:
    raise AssertionError("With no history yet you divided by zero. The formula divides by requests + 1.")
assert _none == 0, "With no history yet, nothing is refused."
assert refuse_at_home(100, 100) == 0, f"When everything is accepted the chance is 0, never negative. Yours is {refuse_at_home(100, 100)}. Keep max(0, ...)."
_v = refuse_at_home(100, 20)
assert abs(_v - 0.6) > 1e-9, "You divided by requests. The formula divides by requests + 1, so that the chance never reaches 1."
assert abs(_v - 60 / 101) < 1e-9, f"100 wanted and 20 accepted: (100 - 2 × 20) / 101 = 0.594. Yours is {_v:.3f}."
assert refuse_at_home(100, 0) < 1, "Even when nothing is accepted, the chance must stay below 1. A client that sends nothing never learns that the server is back."
assert abs(refuse_at_home(120, 100, k=1.1) - 10 / 121) < 1e-9, f"Use k, not a fixed 2. With k = 1.1, 120 wanted and 100 accepted: (120 - 110) / 121 = 0.083. Yours is {refuse_at_home(120, 100, k=1.1):.3f}."
</script>
<div data-hint>Write the fraction as it stands, then wrap it in <code>max(0, ...)</code>.</div>
</py-cell>

Compare the last row with your retry budget. The budget stops extra attempts. This stops first attempts too. The next lesson goes one step further, to a [circuit breaker](#/l/12-production/fallbacks-and-outages) that stops nearly all of them and sends them somewhere else.

### A line has to end somewhere

A limiter turns refusals into waiting, and waiting can be worse. Sixty small requests arrive in the same second. Your limiter sends ten at once and one a second after that, so the last leaves at 50 seconds. If each reply takes 6 seconds and users wait 10, only the 14 that leave within 4 seconds are of use to anybody.

`send_at` already knows this when the request arrives. Compare the time it returns with the deadline, and refuse at once if the answer cannot be there in time. A refusal after a hundredth of a second can be shown, retried later or sent to another model. The same refusal after 50 seconds cannot.

### Who goes first

One line treats a customer's question and a nightly job alike. Google gives every request one of four levels of importance and refuses the least important first. For batch jobs that means a level "for which partial unavailability is expected".

Two levels are enough to start: a person is waiting, or nobody is. Let the second kind send only while the shared bucket is more than half full. Work that can wait hours belongs in a batch API, which has limits of its own at both vendors.

### Time left, not time of day

Send the seconds that remain, not a clock time. gRPC, a widely used library for calls between services, does it for this reason: "propagating it as-is to a server can be problematic as the clocks on the two servers might not be synchronized", so it "converts the deadline to a timeout from which the already elapsed time is already deducted".

Two adjustments from the SRE book: take off "a few hundred milliseconds" for the network and your own work after the reply, and keep an upper limit per call, as you did with `limit`. A third is ours. Streaming changes what the user waits for. If they read along, the deadline that matters is for the first text, and a second, longer one covers the end.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| Limiter at 90% of the limit | Room for clock differences and wrong estimates | A tenth of the allowance |
| A bigger bucket on your side than the provider's | Nothing | 429s at every burst |
| One line for all sizes | Big requests get their turn | Small ones wait behind them |
| Retry budget of 10% | An outage costs 1.1 times the traffic, not 3 | Answers lost while 20 in 100 attempts fail |
| Refusing when little time is left | No work for nobody | A few answers that would have been quicker than usual |

### Common bugs

- **The limit was multiplied by a deploy.** The limiter is per process and you doubled the processes. Symptom: 429s that begin with a scale-up, on every instance.
- **The request bucket is paid and the token bucket is not.** Code that takes from the first bucket, then finds the second empty and returns, loses one request every time. Look at both before you take from either.
- **A job that never starts and never fails.** Its size is above the bucket's size, so it waits for a level that cannot come. Compare the size with the bucket when the job is created.
- **Retries skip the limiter.** The first attempt asks, the retry does not. During an outage most of your traffic is then unlimited.
- **The SDK retries under your budget.** Your budget counts 1,000 calls and the provider receives up to 3,000. Set the SDK's retries to zero.
- **The budget is per call object.** A new `RetryBudget(10)` for each request has seen one call, so it never allows a retry. There must be one for the process.

### Harder exercises

1. Add `may_wait(tokens, now, deadline)` to `Limiter`. It returns `False`, without taking anything, when the request would leave too late.
2. In `run_pool`, set `workers=2` with the mode `none`. Six requests are refused and no job is lost. Explain why two workers are close to harmless and ten are not.
3. Give the retry budget a window: count only the last 60 seconds. What happens to the budget in the first seconds after a quiet night, and what minimum would you allow?
4. Change `ask` so that a stuck search is abandoned after 2 seconds and the answer is written without search results. What must the user be told?
5. A service sends one kind of request, 3,000 input tokens of which 80% are read from the cache. Anthropic's input limit counts only uncached tokens. How many requests a minute fit under 2,000,000? Which other limit do you check next?

### Interview questions

**You run 40 workers against one model API and see 429s, although each worker is far below the limit. What do you do?**
The limit is counted for the organisation, so I need one limiter that all workers ask, with a bucket for requests and one for tokens. Then I look at which of the two runs out, because the fixes differ: smaller prompts and caching for tokens, larger or fewer requests for the request limit.

**Why not divide the limit by the number of workers?**
Busy workers starve while idle ones hold unused allowance, the number of workers changes, and a share can be smaller than one large request, which then never runs. It is a reasonable emergency setting when the shared store is down.

**What is a retry budget, and why is a limit on attempts not enough?**
A limit on attempts bounds one call. If every call fails, three attempts mean three times the traffic at the worst moment. A budget bounds retries as a share of all calls, so in an outage traffic grows by that share. It costs some answers when failures are common but not total.

**A request passes through four services. Where do you set the timeouts?**
One deadline where the request enters. Each service receives the time left, subtracts a little for itself, and passes the rest on. Each call keeps its own upper limit too. If less is left than a step usually needs, stop before the step, above all before a model call that would be billed.

**When is a rate limiter on your own side harmful?**
When it hides overload as waiting. If the line grows longer than users will wait, everyone gets a late answer. Bound the line by the deadline and refuse the rest at once.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="2">

The token bucket holds 2,000 and refills 1,000 a second. The request bucket holds 5. A request of 4,000 tokens arrives. How long does it wait?

<div slot="answer">

2 seconds: (4,000 − 2,000) ÷ 1,000. The request bucket has room, so its wait is 0, and you wait for the slower of the two.

</div>
</recall-q>
<recall-q id="r2">

Ten workers each obey a limiter set to the full limit. What happens, and why does a tenth of the limit each not solve it?

<div slot="answer">

Together they send up to ten times the limit: in the simulation 29 of 60 jobs were answered, about the same as with no limiter. With a tenth each, nothing was refused, but a tenth of the bucket could not hold a big job, so 12 jobs could never go. One shared limiter answered all 60.

</div>
</recall-q>
<recall-q id="r3">

1,000 calls, at most 3 attempts each, and the provider is down. How many requests does it receive without a retry budget, and with one of 10%?

<div slot="answer">

3,000 and 1,100. When only 2 attempts in 100 fail, the budget changes nothing.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="google-sre-handling-overload,google-sre-cascading-failures,grpc-deadlines,anthropic-rate-limits,openai-rate-limits,aws-builders-timeouts-retries"></res-list>
