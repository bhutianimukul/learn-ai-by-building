---
id: 12-production/load-testing
title: Measure 3: load testing
build: A load test that ramps users, finds the knee, then sends requests at a fixed rate and turns the result into a number of servers.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["latency-percentile", "rate-limits"]
widget: load-testing
sources:
  - Locust, Writing a locustfile | https://docs.locust.io/en/stable/writing-a-locustfile.html | opened 2026-12-26
  - Grafana k6, Open and closed models | https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/ | opened 2026-12-26
  - Google, SRE Book, Addressing Cascading Failures | https://sre.google/sre-book/addressing-cascading-failures/ | opened 2026-12-26
  - vLLM, Benchmark CLI | https://docs.vllm.ai/en/latest/benchmarking/cli/ | opened 2026-12-26
  - Anthropic, Rate limits | https://platform.claude.com/docs/en/api/rate-limits | opened 2026-12-26
  - OpenAI, Rate limits | https://developers.openai.com/api/docs/guides/rate-limits | opened 2026-12-26
  - LiteLLM, Benchmarks | https://docs.litellm.ai/docs/benchmarks | opened 2026-12-26
---

Your service answers in 2 seconds when you try it. On launch day, 40 people try it in the same second. A [[load test|load-test]] finds out what happens then, before they do.

You add load step by step and watch two numbers: how many answers come back each second, and how long each one takes. At some point more load stops giving more answers and only adds waiting. That point is the [[knee]]. You will find it, and then find out why it is not the number to plan with.

### What runs on this page

The endpoint is **simulated**: rules and a seeded clock, no model and no network. It works on 8 requests at once and lets 24 more wait. The next one is refused with a 503. Each request takes 1.5 to 2.5 seconds of work, 2 on average. We chose those numbers so that you can check results by hand.

The script at the end of the page can test a real endpoint. **Point it only at a service you run.** Load sent to somebody else's service is an attack, whatever you meant by it.

## Predict

The endpoint works on 8 requests at once and each takes about 2 seconds. 8 users send requests. Each waits for the answer, then sends the next one at once.

<predict-q id="p-double" kind="choice">

You double the users to 16. What changes?

- Twice as many answers per second, same waiting time
- <span data-correct>The same answers per second, twice the waiting time</span>
- The same answers per second, and half the requests fail

<div slot="reveal">

**Same answers, twice the wait.** 8 places ÷ 2 seconds = 4 answers a second, and that is all the endpoint can do. With 16 users, 8 are served and 8 stand in line. Each answer now takes about 4 seconds.

Nothing fails, because the line has room. That is what makes it easy to miss: no error, no alert, and every user waits twice as long.

</div>
</predict-q>

## Play

1. Keep **users who wait**. Run 1, 2, 4, 8, 16, 32 and 64 in order. Where do the upper bars stop growing? What do the lower bars do from there?
2. Switch to **arrivals that do not wait**. Run 3, then 4 a second. The endpoint can do 4. Is 4 fine?
3. Change the traffic to **one tiny prompt** and run a few levels again.

<load-lab id="lab"></load-lab>

The player opens the endpoint at the level you chose last.

<flow-player flow="inside-the-endpoint" input-from="#lab" title="Eight places and a line"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="Two curves over the number of users. Answers per second rise in a straight line and go flat at 8 users. Waiting time is flat until 8 users and then rises. The knee is where both bend.">
  <path class="ink" d="M30 20 L30 210 L285 210"/>
  <text x="196" y="234" font-size="16" class="soft">more users</text>
  <path class="ink" d="M32 206 L128 96 L280 94"/>
  <text x="168" y="84" font-size="17">answers / s</text>
  <path class="ink" d="M32 184 L128 182 L250 60"/>
  <text x="196" y="178" font-size="17">waiting</text>
  <path class="ink hl" d="M128 60 L128 206"/>
  <text x="96" y="48" font-size="20">knee</text>
  <text x="30" y="262" font-size="16" class="soft">right of it, users only buy waiting</text>
</svg>
</figure>

<catch-up id="latency-percentile">

In this lesson: at 8 users, 95 of 100 answers arrive within 2.5 seconds. At 16 users it is 4.6.

</catch-up>

A load test has three parts, and each has a classic mistake.

**1. The load.** There are two ways to make it, and they answer different questions.

| | Closed test | Open test |
|---|---|---|
| Who sends | A fixed number of users. Each waits for its answer | Requests arrive at a fixed rate, answered or not |
| When the endpoint slows down | The users slow down with it | The requests keep coming |
| Finds | The most the endpoint can do: the knee | What your real users would see |

Your visitors do not know each other. A new one arrives whether or not the last one was served, so public traffic is close to an [[open test|open-load-test]]. A nightly job with 8 workers is a [[closed test|closed-load-test]]. k6, a load testing tool, says it plainly: when the target gets slow, a closed test "will wait".

<predict-q id="p-closed" kind="number" answer="1">

A closed test has 8 users. The endpoint gets into trouble and each answer now takes 8 seconds instead of 2. How many requests per second does the test send now?

<div slot="reveal">

**1.** 8 users ÷ 8 seconds. It was 4 a second. The test took its foot off exactly when the endpoint was in trouble.

</div>
</predict-q>

**2. The measurement.** [Measuring latency](#/l/12-production/measuring-latency) built the percentile. Here you add: throw away the first seconds, count refusals apart, and start the clock when the request was **due**, not when your tool found time to send it.

**3. The decision.** A test ends in a sentence such as "3 requests a second per server, with 95 in 100 answers inside 4 seconds". It needs a target, written down before the test.

<figure class="hand-note">
<svg viewBox="0 0 470 140" role="img" aria-label="The knee says 4 per second, which is what the server can do. The capacity to plan with is 3 per second, which is what it can do while answers stay on time.">
  <text x="12" y="34" font-size="21">knee: 4 / s</text>
  <text x="180" y="34" font-size="17" class="soft">what it CAN do, always full</text>
  <text x="12" y="78" font-size="21">capacity: 3 / s</text>
  <text x="180" y="78" font-size="17" class="soft">what it can do ON TIME</text>
  <path class="ink hl" d="M10 86 Q80 92 152 85"/>
  <text x="12" y="122" font-size="17">plan with the second number</text>
</svg>
</figure>

## Code along

A test run is a list of rows, one per request: `due`, `sent`, `done` (seconds) and `status`. The generators `closed_test(users)` and `play(due_times)` and the function `percentile(values, p)` are loaded.

### Step 1: one level, four numbers

Each level runs for 320 seconds. The first 20 are a warm-up: the line is still filling, so they look better than the truth.

<py-cell id="s1-measure" title="Step 1 · measure one level" uses="load_desk">
<script type="text/x-python" data-part="starter">
def measure(log, start=20, end=320):
    rows = [r for r in log if ____]                        # it ended inside the window
    waits = [____ for r in rows if r["status"] == 200]     # seconds, from when it was due
    return {"per_second": len(waits) / (end - start),
            "p95": percentile(waits, 95),
            "mean": sum(waits) / len(waits) if waits else None,
            "errors": ____ if rows else 0}                 # share of the rows that were refused

for users in (8, 16, 64):
    m = measure(closed_test(users))
    print(f"{users:3} users  {m['per_second']:.1f}/s  p95 {m['p95']:.1f} s  errors {m['errors']:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def measure(log, start=20, end=320):
    rows = [r for r in log if start <= r["done"] < end]    # it ended inside the window
    waits = [r["done"] - r["due"] for r in rows if r["status"] == 200]     # seconds, from when it was due
    return {"per_second": len(waits) / (end - start),
            "p95": percentile(waits, 95),
            "mean": sum(waits) / len(waits) if waits else None,
            "errors": 1 - len(waits) / len(rows) if rows else 0}           # share of the rows that were refused

for users in (8, 16, 64):
    m = measure(closed_test(users))
    print(f"{users:3} users  {m['per_second']:.1f}/s  p95 {m['p95']:.1f} s  errors {m['errors']:.0%}")
</script>
<script type="text/x-python" data-part="check">
_log = [{"due": 0, "sent": 0, "done": 2, "status": 200},        # warm-up
        {"due": 9, "sent": 12, "done": 14, "status": 200},      # left 3 s late
        {"due": 12, "sent": 12, "done": 14, "status": 200},
        {"due": 15, "sent": 15, "done": 15, "status": 503},
        {"due": 19, "sent": 19, "done": 21, "status": 200}]     # ended after the window
_m = measure(_log, start=10, end=20)
assert abs(_m["per_second"] - 0.2) < 1e-9, f"In a window from 10 to 20, two requests were answered: 0.2 a second. You got {_m['per_second']}. Keep a row when start <= r['done'] < end."
assert _m["p95"] != 2, "One request was due at 9, left at 12 and was answered at 14. Its user waited 5 seconds. You counted 2, from when it was sent. Use r['done'] - r['due']."
assert _m["p95"] == 5, f"The slowest answer in the window took 5 seconds. You got {_m['p95']}. The wait is r['done'] - r['due']."
assert abs(_m["errors"] - 1/3) < 1e-9, f"Three requests ended in the window and one was refused, so errors is one third. You got {_m['errors']}. Try 1 - len(waits) / len(rows)."
</script>
<div data-hint>A request belongs to the window when it <b>ended</b> there: <code>start &lt;= r["done"] &lt; end</code>.</div>
<div data-hint>The wait is <code>r["done"] - r["due"]</code>. The rows hold everything that ended, and <code>waits</code> only the answers, so the refused share is <code>1 - len(waits) / len(rows)</code>.</div>
</py-cell>

8 and 16 users get the same 4.0 answers a second. At 64 users it is still 4.0, and 89% of the requests are refused. Judged by answers per second alone, the three levels look the same.

### Step 2: ramp, and find the knee

Now run a ladder of levels. The knee is the last level where more users still paid. Our rule: going from one level to the next, answers must grow by at least half as much as users did. Double the users (+100%) and you want at least +50%.

<py-cell id="s2-knee" title="Step 2 · the knee" uses="load_desk" needs="s1-measure">
<script type="text/x-python" data-part="starter">
def knee(rows):
    for a, b in zip(rows, rows[1:]):                       # each level and the next one
        more_users = b["users"] / a["users"] - 1           # 1.0 means twice as many
        more_answers = ____
        if more_answers < more_users / 2:
            return ____
    return None                                            # never got there: the ramp was too short

ramp = [{"users": u, **measure(closed_test(u))} for u in (1, 2, 4, 8, 16, 32)]
for row in ramp:
    print(f"{row['users']:3} users  {row['per_second']:.1f}/s  p95 {row['p95']:.1f} s")
print("knee:", knee(ramp), "  from a short ramp:", knee(ramp[:3]))
</script>
<script type="text/x-python" data-part="solution">
def knee(rows):
    for a, b in zip(rows, rows[1:]):                       # each level and the next one
        more_users = b["users"] / a["users"] - 1           # 1.0 means twice as many
        more_answers = b["per_second"] / a["per_second"] - 1
        if more_answers < more_users / 2:
            return a["users"]
    return None                                            # never got there: the ramp was too short

ramp = [{"users": u, **measure(closed_test(u))} for u in (1, 2, 4, 8, 16, 32)]
for row in ramp:
    print(f"{row['users']:3} users  {row['per_second']:.1f}/s  p95 {row['p95']:.1f} s")
print("knee:", knee(ramp), "  from a short ramp:", knee(ramp[:3]))
</script>
<script type="text/x-python" data-part="check">
_r = [{"users": 10, "per_second": 5.0}, {"users": 20, "per_second": 9.0}, {"users": 30, "per_second": 9.5}]
assert knee(_r) != 30, "From 20 to 30 users the answers grew by about 6% and the users by 50%. The step to 30 did not pay, so the knee is the level before it: return a['users']."
assert knee(_r) == 20, f"10 to 20 users: answers +80%, users +100%, it paid. 20 to 30: +6% against +50%, it did not. The knee is 20. You returned {knee(_r)}. more_answers is b['per_second'] / a['per_second'] - 1."
assert knee(_r[:2]) is None, "A ramp that still pays at its last step has not found the knee. It should return None."
assert knee(ramp) == 8, f"The endpoint has 8 places, and the ramp should find 8. You found {knee(ramp)}."
</script>
<div data-hint><code>more_answers</code> has the same form as the line above it, with <code>per_second</code> in place of <code>users</code>.</div>
<div data-hint><code>b</code> is the level that did not pay. The last one that did is <code>a</code>, so return <code>a["users"]</code>.</div>
</py-cell>

The knee is at 8, which is the number of places. On a real server nobody tells you that number, and this is how you find it. The short ramp returns `None`, which means "go higher", not "no limit".

### Step 3: requests that do not wait

At 8 users the endpoint gave 4.0 answers a second with a p95 of 2.5 seconds. So can it take 4 visitors a second? Send 4 a second and see.

Real arrivals are not evenly spaced. If people arrive independently, the gaps between them are random: many short, a few long. `-math.log(1 - draw())` gives such a gap with an average of 1, where `draw()` is a random number from 0 up to 1. Statisticians call this a [[Poisson process|poisson-arrivals]].

<py-cell id="s3-open" title="Step 3 · a fixed rate" uses="load_desk" needs="s1-measure">
<script type="text/x-python" data-part="starter">
import math

def arrivals(rate, draw, end=320):
    times, now = [], 0.0
    while True:
        now += ____                      # a random gap. At 4 a second it is 0.25 s on average
        if now >= end:
            return times
        times.append(now)

rates = []
for rate in (2, 2.5, 3, 3.5, 4, 4.5, 5):
    log = play(arrivals(rate, rng(1001)))
    rates.append({"rate": rate, **measure(log)})
    print(f"{rate:3}/s asked  {rates[-1]['per_second']:.1f}/s answered  p95 {rates[-1]['p95']:.1f} s  errors {rates[-1]['errors']:.0%}")
</script>
<script type="text/x-python" data-part="solution">
import math

def arrivals(rate, draw, end=320):
    times, now = [], 0.0
    while True:
        now += -math.log(1 - draw()) / rate     # a random gap. At 4 a second it is 0.25 s on average
        if now >= end:
            return times
        times.append(now)

rates = []
for rate in (2, 2.5, 3, 3.5, 4, 4.5, 5):
    log = play(arrivals(rate, rng(1001)))
    rates.append({"rate": rate, **measure(log)})
    print(f"{rate:3}/s asked  {rates[-1]['per_second']:.1f}/s answered  p95 {rates[-1]['p95']:.1f} s  errors {rates[-1]['errors']:.0%}")
</script>
<script type="text/x-python" data-part="check">
_t = arrivals(4, rng(5), end=1000)
assert 3700 < len(_t) < 4300, f"At 4 a second for 1,000 seconds there should be about 4,000 arrivals. You made {len(_t)}. The random gap has an average of 1. Divide it by the rate."
_g = [b - a for a, b in zip(_t, _t[1:])]
assert max(_g) > 3 * min(_g) + 0.5, "Your gaps are all about the same. Real arrivals come in bunches. Use -math.log(1 - draw()) / rate."
assert abs(sum(g < 0.25 for g in _g) / len(_g) - 0.632) < 0.04, "The gaps have the right average and the wrong mix. About 63 in 100 should be shorter than the average. Use -math.log(1 - draw()) / rate."
</script>
<div data-hint>A gap with an average of 1 is <code>-math.log(1 - draw())</code>. At 4 a second the gaps must be 4 times shorter.</div>
</py-cell>

At 4 a second, p95 is 6.6 seconds, not 2.5. Same endpoint, same number of answers per second. The difference is who makes the load. In the closed test, 8 users politely left the moment the places were full. Here four people happen to arrive together, a line forms, and with every place busy it has no slack to drain.

Already at 3.5, below what the endpoint can do, the slow answers take 4.3 seconds.

### Step 4: from a test to a number of servers

The target was: 95 in 100 answers within 4 seconds, and at most 1% refused. Find the highest rate that holds, and stop at the first one that fails. A higher rate that passes after a lower one failed was lucky.

<py-cell id="s4-capacity" title="Step 4 · capacity" uses="load_desk" needs="s1-measure,s3-open">
<script type="text/x-python" data-part="starter">
import math

def capacity(rows, target, max_errors=0.01):
    best = None
    for row in rows:                                   # rates in rising order
        if ____:                                       # too slow, or too many refused
            break
        best = row["rate"]
    return best

def servers(peak, each, spare=1):
    """Whole servers for this peak, and still enough when `spare` of them are gone."""
    return ____

each = capacity(rates, target=4)
print("one server:", each, "requests a second")
print("for a peak of 20 a second:", servers(20, each), "servers")
print("planned with the knee instead:", servers(20, 4, spare=0))
</script>
<script type="text/x-python" data-part="solution">
import math

def capacity(rows, target, max_errors=0.01):
    best = None
    for row in rows:                                   # rates in rising order
        if row["p95"] > target or row["errors"] > max_errors:      # too slow, or too many refused
            break
        best = row["rate"]
    return best

def servers(peak, each, spare=1):
    """Whole servers for this peak, and still enough when `spare` of them are gone."""
    return math.ceil(peak / each) + spare

each = capacity(rates, target=4)
print("one server:", each, "requests a second")
print("for a peak of 20 a second:", servers(20, each), "servers")
print("planned with the knee instead:", servers(20, 4, spare=0))
</script>
<script type="text/x-python" data-part="check">
def _row(rate, p95, errors=0):
    return {"rate": rate, "p95": p95, "errors": errors}
assert capacity([_row(1, 2), _row(2, 3), _row(3, 5)], 4) == 2, f"p95 is 5 seconds at rate 3 and the target is 4. The answer is 2. You returned {capacity([_row(1, 2), _row(2, 3), _row(3, 5)], 4)}."
assert capacity([_row(1, 2), _row(2, 3, 0.2)], 4) == 1, "At rate 2 the answers were quick, and 20% of the requests were refused. A fast refusal is not a pass. Test row['errors'] > max_errors too."
assert capacity([_row(1, 9)], 4) is None, "When the first rate already fails, there is no capacity to report: None."
assert capacity([_row(1, 4)], 4) == 1, "Exactly on the target counts as met. Use > and not >=."
assert servers(20, 3) == 8, f"20 / 3 is 6.7, so 7 servers, and 1 spare: 8. You got {servers(20, 3)}. Round up with math.ceil, then add the spare."
assert servers(6, 3, spare=0) == 2, "6 a second at 3 each is exactly 2 servers. math.ceil does not add one here."
</script>
<div data-hint>Two things can fail a level: <code>row["p95"] &gt; target</code> <b>or</b> <code>row["errors"] &gt; max_errors</code>.</div>
<div data-hint>You cannot run 6.7 servers: <code>math.ceil(peak / each) + spare</code>.</div>
</py-cell>

Capacity is 3 a second, three quarters of the knee. The plan is 8 servers. Planned with the knee it would have been 5, all of them always full. This assumes something in front spreads the requests evenly.

## Break it

<break-it id="b1">

**Experiment 1: one tiny prompt.** Real requests need half a second of reading and 50 to 100 tokens of writing. A colleague's test sends `Say hello` every time. The endpoint has already read that prompt, and the reply is 20 tokens at 50 a second.

<predict-q id="b1-p" kind="number" answer="20" tolerance="0.5">

8 places, 0.4 seconds each. How many answers a second will the test report at 8 users? (With real requests it was 4.)

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the easy prompt" uses="load_desk" needs="s1-measure,s2-knee">
<script type="text/x-python" data-part="starter">
levels = (2, 4, 8, 16)
for name, easy in (("real traffic", False), ("one tiny prompt", True)):
    ramp = [{"users": u, **measure(closed_test(u, one_prompt=easy))} for u in levels]
    top = max(row["per_second"] for row in ramp)
    print(f"{name:16} knee at {knee(ramp)} users, at most {top:.1f} answers a second")
</script>
</py-cell>

<div slot="why">

**20, five times too many.** And the knee is at 8 users in both tests, so nothing looks odd.

For a normal web endpoint, requests are often alike. For a model they are not: work grows with the tokens read and, above all, with the tokens written. Repeating one prompt also hits every [cache](#/l/12-production/prompt-and-semantic-caching) on the way. Replay a sample of your own traffic, with its mix of lengths, and remove personal data first. Report capacity with its mix: "3 a second at 75 tokens out on average".

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the test tool is the limit.** The load generator has a pool of 4 connections, a default somebody forgot. You ask it for 1, 2 and 3 requests a second. The endpoint can take 3 on time.

<predict-q id="b2-p" kind="choice">

At 3 a second, what does the test's report show if it starts the clock when a request leaves?

- 3.0 answers a second, 3.2 seconds
- <span data-correct>2.0 answers a second, 2.5 seconds</span>
- 2.0 answers a second, 99 seconds

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · four connections" uses="load_desk" needs="s1-measure,s3-open">
<script type="text/x-python" data-part="starter">
for rate in (1, 2, 3):
    log = play(arrivals(rate, rng(1001)), connections=4)
    rows = [r for r in log if 20 <= r["done"] < 320]
    m = measure(log)
    from_leaving = percentile([r["done"] - r["sent"] for r in rows], 95)
    busy = sum(r["done"] - r["start"] for r in rows) / 300 / 8
    print(f"{rate}/s asked  {m['per_second']:.1f}/s answered | p95 from leaving {from_leaving:.1f} s,"
          f" from due {m['p95']:.0f} s | endpoint {busy:.0%} busy")
</script>
</py-cell>

<div slot="why">

**2.0 a second and 2.5 seconds.** The report says: "it cannot do more than 2, and it is quick". Both halves mislead. The endpoint is half idle. The requests wait inside your own tool, in a line nobody measured. From the moment they were due, the slow ones took 99 seconds.

<figure class="hand-note">
<svg viewBox="0 0 440 100" role="img" aria-label="Flat answers and rising latency: the endpoint is full. Flat answers and flat latency: the test tool is full.">
  <text x="12" y="34" font-size="20">flat + rising = endpoint full</text>
  <text x="12" y="72" font-size="20">flat + flat = my tool is full</text>
  <path class="ink hl" d="M10 80 Q130 86 256 79"/>
</svg>
</figure>

Learn the pattern. **Answers go flat and latency goes up: the endpoint is full. Answers go flat and latency stays flat: something in front of it is full**, usually your tool, its connection pool or its processor. Look at the endpoint's own load too. If it is bored, your test is the bottleneck.

</div>
</break-it>

## In real models

What we expect to last:

- **Throughput and waiting time belong together.** Either one alone hides the knee.
- **Tokens are the load, not requests.** The mix of lengths is part of the result.
- **Go past the limit on purpose, in a place where it hurts nobody.** Google's SRE book: "Load test components until they break." A good service then refuses the extra requests and keeps answering the others at the same rate.

**A real knee.** LiteLLM publishes tests of its gateway, with a pretend model behind it that waits 200 ms. One pod with four workers, five minutes per level, on 20 November 2026. "Overhead" is the time the gateway itself adds to an ordinary (not streaming) request:

| Requests per second | p99 overhead |
|---|---|
| 100 | 47 ms |
| 150 | 91 ms |
| 200 | 651 ms |

From 150 to 200, load grew by a third and the overhead by seven times. They advise planning with about 100. It is the vendor's own test of its own product, and it states the machine, the mix and the warm-up, as a good report should.

<right-now checked="2026-12-26">

**The tools, and the word they use for each kind of load.** <claim-tag kind="documented"></claim-tag>

| | Closed | Open |
|---|---|---|
| Locust | The default: users with a `wait_time` between tasks | `constant_throughput` or `poisson` come close. The docs warn that a wait time "can only constrain the throughput, not launch new Users to reach the target" |
| k6 | "Virtual users" | The arrival-rate executors |
| vLLM's `vllm bench serve` | `--max-concurrency` | `--request-rate`. **Its default is `inf`: everything is sent at once.** With a number, the gaps are random as in step 3 |

**You cannot find the knee of a vendor's API, and you should not try.** You meet your account's limits long before. Read them instead, and add this: both large vendors also limit how fast you *grow*.

- Anthropic has *ramp limits*. After a sharp increase you can get a 429 "even while you're under your ITPM and OTPM rate limits" (input and output tokens per minute). The error code is `ramp_limit_exceeded`. Its advice: increase "by at most one step per minute". The size of a step depends on the model, and the error message usually names it.
- OpenAI answers 429 with the code `slow_down`. Its rule of thumb: from 1 million input tokens a minute, grow "by no more than 50% every 15 minutes".

So a sudden test of your own app, with a real vendor behind it, can fail for a reason that a slow ramp never shows. So can a launch.

Sources: [Locust](https://docs.locust.io/en/stable/writing-a-locustfile.html) · [k6](https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/) · [vLLM](https://docs.vllm.ai/en/latest/benchmarking/cli/) · [Anthropic](https://platform.claude.com/docs/en/api/rate-limits) · [OpenAI](https://developers.openai.com/api/docs/guides/rate-limits) · [LiteLLM](https://docs.litellm.ai/docs/benchmarks)

</right-now>

**What to do with this as an engineer**

1. Test your own code with a pretend model behind it. It is free, repeatable, and finds your pools, locks and timeouts.
2. Then run one short, slow, paid test with the real model, to learn real token counts and times.
3. Write the target first. Report capacity with the target, the traffic mix and the date.

## Go deeper

### Check a test with one multiplication

[Little's law](#/l/12-production/estimating-cost-and-latency~how-many-are-in-progress-at-once) says: in progress = answers per second × seconds each. In a closed test you know how many are in progress, because it is the number of users. So every row of a closed test can be checked.

<py-cell id="d1-adds-up" title="Exercise · which report is wrong?" uses="load_desk">
<script type="text/x-python" data-part="starter">
def adds_up(row):
    """True when users and answers x seconds agree to within 10% of the users."""
    in_progress = ____                          # what the measured numbers imply
    return ____

reports = [
    {"name": "A", "users": 8,  "per_second": 4.0, "mean": 2.0},
    {"name": "B", "users": 32, "per_second": 4.0, "mean": 8.0},
    {"name": "C", "users": 32, "per_second": 2.0, "mean": 2.0},
]
for r in reports:
    print(r["name"], "adds up" if adds_up(r) else "does not add up")
</script>
<script type="text/x-python" data-part="solution">
def adds_up(row):
    """True when users and answers x seconds agree to within 10% of the users."""
    in_progress = row["per_second"] * row["mean"]        # what the measured numbers imply
    return abs(in_progress - row["users"]) <= row["users"] / 10

reports = [
    {"name": "A", "users": 8,  "per_second": 4.0, "mean": 2.0},
    {"name": "B", "users": 32, "per_second": 4.0, "mean": 8.0},
    {"name": "C", "users": 32, "per_second": 2.0, "mean": 2.0},
]
for r in reports:
    print(r["name"], "adds up" if adds_up(r) else "does not add up")
</script>
<script type="text/x-python" data-part="check">
assert adds_up(reports[0]), "4 answers a second x 2 seconds = 8 in progress, and there were 8 users. Report A adds up."
assert adds_up(reports[1]), "4 x 8 = 32. Report B adds up: slow, and honest."
assert not adds_up(reports[2]), "2 x 2 = 4 in progress, and the report claims 32 users. It does not add up."
assert not adds_up({"users": 10, "per_second": 6.0, "mean": 2.0}), "6 x 2 = 12 against 10 users is 20% too many. Too many is wrong as well as too few: use abs(...)."
assert adds_up({"users": 100, "per_second": 47.5, "mean": 2.0}), "95 against 100 is within 10%. Allow a difference of row['users'] / 10."
</script>
<div data-hint>Little's law: <code>row["per_second"] * row["mean"]</code>. Use the mean, not p95.</div>
<div data-hint>The difference may go either way: <code>abs(in_progress - row["users"]) &lt;= row["users"] / 10</code>.</div>
</py-cell>

Report C has the numbers of Experiment 2's four connections, timed from leaving. A closed test with 32 users would claim this while 28 of them waited inside the tool. The law needs a steady state, so leave the warm-up out. If your users pause between requests, count the pause: users = answers per second × (seconds each + pause).

### Late answers are not answers

At 5 requests a second the endpoint still produces 4.0 answers a second. Everyone who got one waited, in the slow cases, 8 seconds. If people leave after 4, the server is fully busy with work for nobody. [[Goodput|goodput]] counts only the answers that arrive in time.

The line decides how much of that happens. Try five lengths.

<py-cell id="d2-goodput" title="Exercise · how long should the line be?" uses="load_desk">
<script type="text/x-python" data-part="starter">
def goodput(log, target, start=20, end=320):
    """Answers per second that ended in the window, were answers, and took at most `target` seconds from due."""
    good = [r for r in log if ____]
    return len(good) / (end - start)

for line in (0, 4, 8, 16, 24):
    log = open_test(5, line=line)
    m = measure(log)
    print(f"line {line:2}: {m['per_second']:.1f}/s answered, {goodput(log, 4):.1f}/s in time, {m['errors']:.0%} refused")
</script>
<script type="text/x-python" data-part="solution">
def goodput(log, target, start=20, end=320):
    """Answers per second that ended in the window, were answers, and took at most `target` seconds from due."""
    good = [r for r in log if start <= r["done"] < end and r["status"] == 200 and r["done"] - r["due"] <= target]
    return len(good) / (end - start)

for line in (0, 4, 8, 16, 24):
    log = open_test(5, line=line)
    m = measure(log)
    print(f"line {line:2}: {m['per_second']:.1f}/s answered, {goodput(log, 4):.1f}/s in time, {m['errors']:.0%} refused")
</script>
<script type="text/x-python" data-part="check">
_log = [{"due": 10, "sent": 10, "done": 12, "status": 200}, {"due": 10, "sent": 13, "done": 15, "status": 200},
        {"due": 14, "sent": 14, "done": 14, "status": 503}, {"due": 1, "sent": 1, "done": 3, "status": 200},
        {"due": 12, "sent": 12, "done": 16, "status": 200}]
_g = goodput(_log, 4, start=10, end=20)
assert abs(_g - 0.3) > 1e-9, "You counted 3. Either the refusal at second 14 (quick, but not an answer: check the status), or the one that was due at 10 and arrived at 15 (use due, not sent)."
assert abs(_g - 0.2) < 1e-9, f"In the window 10 to 20 there are two good answers (2 s and exactly 4 s), so 0.2 a second. You got {_g}. Test the window, the status and the wait."
</script>
<div data-hint>Three conditions with <code>and</code>: inside the window, <code>r["status"] == 200</code>, and <code>r["done"] - r["due"] &lt;= target</code>.</div>
</py-cell>

With a line of 24, almost no answer is in time. With a line of 4 it is 3.9 a second, close to the most the endpoint can do. About the same share of requests is refused in both, 17% and 19%. The long line does not save those requests. It only makes everyone else late.

A rule to start from: the longest useful line is (target − time for the work) × answers per second. Here (4 − 2) × 4 = 8, and a little less is safer, because some requests take longer than 2 seconds. [Rate limits, timeouts and retries](#/l/12-production/rate-limits-and-timeouts) shows what the caller should do with the refusals.

### Why waiting starts before the limit

At 3 a second the places are about three quarters busy, and a quarter of the capacity is free. Still some requests wait, because arrivals bunch. When a bunch arrives, the free quarter is what drains it. The less is free, the longer each bunch stays, and new ones land on top.

<py-cell id="d3-busy" title="Run · busy against waiting" uses="load_desk">
<script type="text/x-python" data-part="starter">
print("rate  busy   mean wait in line    p95 of the answer")
for rate in (2, 2.5, 3, 3.5, 3.8, 4):
    busy = line = p95 = 0
    for seed in range(1, 11):                                    # ten runs, averaged
        log = open_test(rate, seed=seed)
        rows = [r for r in log if 20 <= r["done"] < 320 and r["status"] == 200]
        busy += sum(r["done"] - r["start"] for r in rows) / 300 / 8 / 10
        line += sum(r["start"] - r["sent"] for r in rows) / len(rows) / 10
        p95 += measure(log)["p95"] / 10
    print(f"{rate:4}  {busy:4.0%}   {line:6.2f} s              {p95:.1f} s")
</script>
</py-cell>

The time in line barely moves up to about 60% busy, then bends upward. The exact curve depends on the number of places, the spread of the work and the bunching of arrivals. With one place instead of 8 it bends much earlier. That is why one large pool beats several small ones.

A model server adds an effect that our simulation leaves out. It works on many replies together, in a batch, and each reply gets a little slower as the batch grows. So its places are not fixed, and the knee is rounder. Which limit you hit first, computing or memory, belongs to the [module on inference](#/map).

### One run is one sample

Our capacity of 3 came from one seed. With twenty seeds, the same steps gave 3 in fourteen runs and 3.5 in six. On this ladder 3.5 is a coin that sometimes lands well. Two habits follow: repeat the levels next to your answer, and take the lower number.

Rare events need length. A p99 over 300 seconds at 3 a second rests on the slowest 9 answers.

### Five shapes of load

| Shape | What you do | What it finds |
|---|---|---|
| Ramp | Rising levels, minutes each | The knee, the capacity |
| Spike | From normal to three times normal in a second | Cold starts, ramp limits, autoscaling that is too slow |
| Soak | 70% of capacity for hours | Leaks, full disks, connections that are never returned |
| Overload and back | Well past the limit, then normal again | Whether it recovers without a human |
| Failure | At normal load, stop one server | Whether the spare is enough |

The SRE book asks for the fourth by name: "understand how the component behaves as it returns to nominal load". A service whose clients retry may not come back, because the retries keep it full. It also suggests trying both a gradual ramp and a sudden jump, since caches make them differ.

### Test an endpoint of your own

The full script below uses only Python's standard library. Without arguments it repeats this page. Two more ways:

```
python load-testing.py --local
python load-testing.py --url http://localhost:8000/v1/chat --body request.json --rates 1,2,4
```

`--local` starts a small endpoint on your machine and tests it over real HTTP. It has 8 places of 0.1 seconds, so at most 80 a second. One run on a laptop, 4 seconds a level, so a rough picture:

| Asked per second | 20 | 40 | 60 | 80 | 100 |
|---|---|---|---|---|---|
| p95, seconds | 0.13 | 0.12 | 0.15 | 0.21 | 1.68 |

The script tests `localhost` freely. For another host you must repeat its name with `--own`. It refuses the large vendors' addresses in any case, stops at 5% errors, and never sends more than 2,000 requests. Before you point any tool at a shared system:

- Get a yes in writing from whoever runs it, and from whoever is on call that day.
- Know what is behind it. A test of your chat page is also a test of its database, its e-mail sender and its paid model.
- Price it. At 3 a second for 10 minutes, with 1,000 tokens in and 75 out on a model at $2 and $10 per million, 1,800 requests cost 1,800 × ($0.002 + $0.00075) = $4.95. Cheap here, and not at 100 a second for a day.
- Know how you stop it, and stop on errors by itself.

### Common bugs

| Symptom | Cause | Fix |
|---|---|---|
| Capacity is several times what production shows | One short prompt, cached and with a tiny reply | Replay a sample with the real mix of lengths |
| Answers flat, latency flat | The tool is full: connections, threads, processor | More connections or machines. Check the endpoint's own load |
| The test is fine, launch is not | Closed test for open traffic | Test at a fixed rate |
| Latency improves under overload | Refusals counted as quick answers | Percentile over answers only, refusals apart |
| First level looks best | Warm-up, or an empty line | Drop the first part of every level |
| First level looks worst | Cold start, and it stayed in the average | The same |
| Results change from day to day | Someone else's load on the same machine, or too short a run | Repeat, and write down what else ran |

### Harder exercises

1. Give the simulated users a pause of 6 seconds between answer and next question. Predict the knee with Little's law before you run it. (Each user then takes 8 seconds per round, so 4 × 8 = 32 users.)
2. Add a second kind of request that needs 10 seconds and is 1 in 20. How much capacity is left at the same target?
3. Change the endpoint so that each busy place slows the others by 3%. Where is the knee now, and is it still sharp?

### Interview questions

**What is the difference between an open and a closed load test, and when do you use each?** A closed test has a fixed number of users who wait for answers, so its load falls when the system slows down. It finds maximum throughput, and it fits a worker pool. An open test sends at a fixed rate whatever happens. It shows what independent users see, including the growing line.

**Throughput went flat at 200 a second and latency did not move. What do you check?** The load generator. A full server shows rising latency. Flat and flat means requests queue somewhere the clock does not cover: the tool's connection pool, its processor, or a limiter in front. Compare the server's own busy time, and measure from the due time.

**Your server can do 4 requests a second. Peak traffic is 4 a second. Do you need one server?** No. At full use the line has nothing left to drain it. Find the rate at which p95 still meets the target, here 3. Divide the peak by it, round up, and add a spare: ceil(4 ÷ 3) + 1 = 3.

**How is load testing a model endpoint different from testing a web endpoint?** The work per request varies with tokens in and out, so the mix of lengths is part of the result. Caches make repeated prompts unreal. Requests are long and expensive, so runs cost money. With a vendor behind you, the limit is your account and how fast you grow.

**Why would you make a queue shorter?** Beyond (target − work time) × throughput, a waiting request will be late anyway. A long queue then keeps the server busy with answers nobody wants. A shorter one refuses early, and the caller can go elsewhere.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Answers per second went flat. Latency also stayed flat. Where is the bottleneck?

<div slot="answer">

In front of the endpoint, usually your own load tool. A full endpoint shows **rising** latency. Check whether the endpoint is busy at all.

</div>
</recall-q>
<recall-q id="r2">

Why can a closed test at the knee show 2.5 seconds when real visitors at the same rate see 6.6?

<div slot="answer">

Its users wait for their answers, so a line never forms. Real visitors arrive in bunches and do not wait for each other. At full use the line cannot drain.

</div>
</recall-q>
<recall-q id="r3" answer="8">

One server meets the target at 3 requests a second. The peak is 20 a second. How many servers, with one spare?

<div slot="answer">

**8.** 20 ÷ 3 = 6.7, rounded up to 7, plus 1.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="locust-writing-locustfile,k6-open-closed,google-sre-cascading-failures,vllm-benchmark-latency-metrics"></res-list>
