---
id: 12-production/measuring-latency
title: Measuring latency
build: A client that times itself, failures included, and a report of p50, p95 and p99 that drops warm-up, keeps the people who gave up, and splits by kind of request.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["latency-percentile", "streaming-events"]
widget: measuring-latency
sources:
  - Google, Site Reliability Engineering, ch. 6, Monitoring Distributed Systems | https://sre.google/sre-book/monitoring-distributed-systems/ | opened 2026-12-26
  - Google, Site Reliability Engineering, ch. 4, Service Level Objectives | https://sre.google/sre-book/service-level-objectives/ | opened 2026-12-26
  - vLLM, Benchmark CLI, Understanding the Latency Metrics | https://docs.vllm.ai/en/latest/benchmarking/cli/ | opened 2026-12-26
  - vLLM, Metrics (design page) | https://docs.vllm.ai/en/latest/design/metrics/ | opened 2026-12-26
  - Prometheus, Histograms and summaries | https://prometheus.io/docs/practices/histograms/ | opened 2026-12-26
  - Anthropic, Reducing latency | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency | opened 2026-12-26
  - Dean and Barroso, The Tail at Scale, Communications of the ACM 56 (abstract) | https://research.google/pubs/the-tail-at-scale/ | 2013
---

[The streaming lesson](#/l/8-building/streaming) put two clocks on one reply: the first text and the end. A service answers thousands of requests, and no single number describes them all. In this lesson you build the instrument: a client that times every request, whether it works or not, and a report that says how long a typical person waits and how long the unlucky ones wait. Then you break the report in two ways that make a service look faster than it is.

### What runs on this page

- **The thousand timings are a simulation.** Our code invents them from a fixed starting number, so you see the same ones we did. No model runs and no vendor was timed. Never quote these numbers as the speed of anything.
- **The measuring code is real.** You could point it at a real API unchanged.
- **One cell takes a real timing**: of a small Python function, in your browser, in Go deeper.

The simulation's assumptions, all ours:

| Part of a request | What we assumed |
|---|---|
| Network | 40 to 80 ms |
| Waiting in line at the server | 150 ms on average. 6 requests in 100 meet a busy moment and wait 4 to 20 seconds more |
| Reading the prompt | 10 tokens a millisecond. 90 prompts in 100 are short (300 to 700 tokens), 10 are long (15,000 to 25,000) |
| Writing the reply | 50 to 400 tokens, at 40 to 80 tokens a second |
| Refused at once | 2 requests in 100 |

## Predict

A service answers 100 requests. 94 of them take 1 second each. The other 6 take 17 seconds each. The average is (94 × 1 + 6 × 17) ÷ 100 = 1.96 seconds, and the dashboard shows "about 2 seconds".

<predict-q id="p-mean" kind="number" answer="0">

How many of the 100 people waited about 2 seconds?

<div slot="reveal">

**None.** 94 waited 1 second and 6 waited 17. The average describes nobody. It also hides the problem: "2 seconds" sounds fine, and six people sat through 17.

Now sort the 100 times. Number 50 is 1 second. Number 95 is 17 seconds. Those two numbers, side by side, say what happened.

</div>
</predict-q>

## Play

A thousand simulated requests, drawn again each time you move something. Three things to try:

1. Drag the busy moments from 6 down to 0 and back. Which of the four numbers moves least, and which moves most?
2. Set the time limit to 10 seconds. Then tick **Leave out the requests that gave up** and watch p95. Did anybody's wait get shorter?
3. Switch to **the first text**. How far apart are p50 and p95 now?

<latency-lab id="lab"></latency-lab>

The player takes the first twenty of your requests and finds the percentiles by hand. It stops twice to ask you.

<flow-player flow="twenty-requests" input-from="#lab" title="Twenty requests, sorted"></flow-player>

## The idea

<catch-up id="latency-percentile">

In this lesson: 985 simulated replies have a p50 of 4.33 seconds and a p95 of 10.38 seconds. One person in twenty waits longer than that.

</catch-up>

You already watch p95 on ordinary services. Three things are different when the service is a model.

**There are two waits, not one.** The [[time to first token|time-to-first-token]] is how long a person stares at nothing. Then the reply is written, and its pace is the [[tokens per second|tokens-per-second]]. The two have different causes, so one number for both tells you little.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="A request in three parts. Waiting in line and reading the prompt come before the first text. Writing comes after it. The first part grows with load and prompt length. The second grows with reply length.">
  <path class="ink" d="M14 60 L446 60 M14 48 L14 72 M190 48 L190 72 M446 48 L446 72"/>
  <text x="22" y="42" font-size="18">in line + reading</text>
  <text x="270" y="42" font-size="18">writing</text>
  <path class="ink hl" d="M190 78 L190 100"/>
  <text x="146" y="120" font-size="18">first text</text>
  <text x="14" y="98" font-size="16" class="soft">load, prompt</text>
  <text x="300" y="98" font-size="16" class="soft">reply length × pace</text>
  <text x="14" y="156" font-size="16" class="soft">two waits, two causes, two numbers.</text>
</svg>
</figure>

**Healthy requests differ a lot.** A lookup by id takes about the same time for every id. A model's reply of 400 tokens takes eight times as long to write as one of 50 at the same pace, and nothing is wrong. So part of the spread is what people asked for, and you must split it off before you look for trouble.

**A slow request often ends as no request.** Clients give up. A refused call comes back in milliseconds, and a call that hit the time limit has no finish time at all. Your report must decide what to do with both.

The slow end of the sorted list is called the [[tail|tail-latency]]. Google's book on running services puts the danger this way: "If you run a web service with an average latency of 100 ms at 1,000 requests per second, 1% of requests might easily take 5 seconds."

<predict-q id="p-moves" kind="choice">

In the simulation, 6 requests in 100 meet a busy moment. Take the busy moments away. Which number falls by more than half?

- The mean
- p50
- <span data-correct>p99</span>

<div slot="reveal">

**p99**, from 21.62 to 9.34 seconds. p50 goes from 4.33 to 4.21, and the mean from 5.02 to 4.35. A chart of the mean would show a small bump. A chart of p50 would show nothing.

</div>
</predict-q>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="p50 answers: is it normally fine? p95 answers: how bad is it for one in twenty? The mean answers how much machine time in total, and is not a person's wait.">
  <text x="12" y="30" font-size="19">p50: a normal day</text>
  <text x="12" y="66" font-size="19">p95: 1 in 20 has it worse</text>
  <path class="ink hl" d="M10 74 Q120 80 240 73"/>
  <text x="12" y="110" font-size="19">mean: nobody's wait</text>
  <path class="ink no" d="M8 105 L190 98"/>
  <text x="12" y="146" font-size="16" class="soft">the mean is for capacity:</text>
  <text x="12" y="168" font-size="16" class="soft">mean × count = total time</text>
</svg>
</figure>

## Code along

Four steps: time one request, compute a percentile, build a report, split it. Gaps are marked `____`.

### Step 1: time one request, however it ends

`measure` gets a function that opens a stream, and a clock. The clock is an argument so that a test can use a fake one: `FakeClock` moves only when the simulated stream waits. In production you pass a real one.

<catch-up id="streaming-events">

In this lesson: a stream opens with a `start` event that carries no text. The first *text* event is what a person sees.

</catch-up>

<py-cell id="s1-measure" title="Step 1 · a stopwatch that survives failure" uses="latency_sim">
<script type="text/x-python" data-part="starter">
def measure(open_stream, clock):
    sent = clock()                                  # before the request leaves
    first, tokens, outcome = None, 0, "ok"
    try:
        for event in open_stream():
            if event["type"] == "text":
                if ____:                            # is this the first text?
                    first = clock()
                tokens += event["tokens"]
    except TimeoutError:
        outcome = "timeout"                         # we gave up waiting
    except ConnectionError:
        outcome = "error"                           # the server refused
    done = clock()                                  # reached in all three cases
    return {"outcome": outcome,
            "ttft_ms": None if first is None else ____,
            "total_ms": ____,
            "tokens": tokens}

for plan in (GOOD_PLAN, CUT_PLAN, REFUSED_PLAN):    # three simulated requests
    clock = FakeClock()                             # starts at 5000 ms, like a clock that was already running
    print(measure(fake_stream(clock, plan), clock))
</script>
<script type="text/x-python" data-part="solution">
def measure(open_stream, clock):
    sent = clock()                                  # before the request leaves
    first, tokens, outcome = None, 0, "ok"
    try:
        for event in open_stream():
            if event["type"] == "text":
                if first is None:                   # is this the first text?
                    first = clock()
                tokens += event["tokens"]
    except TimeoutError:
        outcome = "timeout"                         # we gave up waiting
    except ConnectionError:
        outcome = "error"                           # the server refused
    done = clock()                                  # reached in all three cases
    return {"outcome": outcome,
            "ttft_ms": None if first is None else first - sent,
            "total_ms": done - sent,
            "tokens": tokens}

for plan in (GOOD_PLAN, CUT_PLAN, REFUSED_PLAN):    # three simulated requests
    clock = FakeClock()                             # starts at 5000 ms, like a clock that was already running
    print(measure(fake_stream(clock, plan), clock))
</script>
<script type="text/x-python" data-part="check">
def _run(plan, start=5_000):
    _c = FakeClock(start)
    return measure(fake_stream(_c, plan), _c)
_g = _run(GOOD_PLAN)
assert _g["ttft_ms"] != 5800, "ttft_ms is 5800. That is the time on the clock, not a duration. Subtract the moment you sent the request: first - sent."
assert _g["ttft_ms"] != 1200, "ttft_ms is 1200, which is when the LAST text arrived. Set `first` only while it is still None: if first is None."
assert _g["ttft_ms"] == 800, f"The first text of the good request arrives 800 ms after it was sent. You returned {_g['ttft_ms']}."
assert _g["total_ms"] != 500, "total_ms is 500. That is the writing time, from the first text to the end. The total starts when the request was sent: done - sent."
assert _g["total_ms"] == 1300, f"The good request ends after 1300 ms. You returned {_g['total_ms']}. The total is done - sent."
_c = _run(CUT_PLAN)
assert _c["outcome"] == "timeout" and _c["total_ms"] == 30_000 and _c["ttft_ms"] == 800, f"The cut request showed text at 800 ms and gave up at 30,000 ms. You returned {_c}."
_r = _run(REFUSED_PLAN)
assert _r["outcome"] == "error" and _r["ttft_ms"] is None and _r["total_ms"] == 60, f"The refused request has no first text and lasted 60 ms. You returned {_r}."
_text = {"type": "text", "tokens": 1}
assert _run([(0, _text), (100, _text)], 0)["ttft_ms"] == 0, "With a clock that starts at 0 and text that arrives at once, `first` is 0, and `not first` is true again for the next text. Test `first is None`."
</script>
<div data-hint><code>first</code> starts as <code>None</code>. The first text is the one that arrives while it is still <code>None</code>.</div>
<div data-hint>Both durations count from the same moment: <code>first - sent</code> and <code>done - sent</code>. <code>TypeError</code> with <code>NoneType</code> means you subtracted <code>first</code> for the total, and a refused request has no first text.</div>
</py-cell>

Look at the second line. That request showed one word at 800 ms and then nothing for 29 seconds. Its time to first token is excellent. Only the outcome and the total show that it failed.

### Step 2: a percentile

Sort, then count. The [[percentile]] rule used here is called nearest rank: p95 is the smallest measured time that at least 95 in 100 requests do not exceed.

<py-cell id="s2-percentile" title="Step 2 · percentile" uses="latency_sim">
<script type="text/x-python" data-part="starter">
import math

def percentile(values, p):
    ordered = sorted(values)
    rank = max(1, math.ceil(____))        # which one, counting from 1: p in 100 of how many?
    return ordered[____]                  # Python counts from 0

twenty = list(range(1, 21))               # requests that took 1, 2, 3 ... 20 seconds
print("p50", percentile(twenty, 50), " p95", percentile(twenty, 95))

waits = [r["total_ms"] for r in simulate() if r["outcome"] == "ok"]
print(len(waits), "simulated replies, mean", seconds(mean(waits)))
for p in (50, 95, 99):
    print(f"p{p}", seconds(percentile(waits, p)))
</script>
<script type="text/x-python" data-part="solution">
import math

def percentile(values, p):
    ordered = sorted(values)
    rank = max(1, math.ceil(p * len(ordered) / 100))      # which one, counting from 1
    return ordered[rank - 1]                              # Python counts from 0

twenty = list(range(1, 21))               # requests that took 1, 2, 3 ... 20 seconds
print("p50", percentile(twenty, 50), " p95", percentile(twenty, 95))

waits = [r["total_ms"] for r in simulate() if r["outcome"] == "ok"]
print(len(waits), "simulated replies, mean", seconds(mean(waits)))
for p in (50, 95, 99):
    print(f"p{p}", seconds(percentile(waits, p)))
</script>
<script type="text/x-python" data-part="check">
_t = list(range(1, 21))
try:
    _p95 = percentile(_t, 95)
    _p100 = percentile(_t, 100)
except IndexError:
    raise AssertionError("The index ran past the end of the list. A rank counts from 1 and Python's lists from 0, so the item is ordered[rank - 1].")
assert _p95 != 20, "p95 of the numbers 1 to 20 came out as 20, the slowest. 95 in 100 of 20 is 19, so it is the 19th. A rank counts from 1 and Python from 0: ordered[rank - 1]."
assert _p95 == 19, f"p95 of the numbers 1 to 20 should be 19: 95 × 20 ÷ 100 = 19. You returned {_p95}. The rank is p * len(ordered) / 100."
assert percentile(_t, 50) == 10, f"p50 of the numbers 1 to 20 should be 10, the tenth. You returned {percentile(_t, 50)}."
assert _p100 == 20, "p100 should be the slowest."
assert percentile([5, 1, 3], 50) == 3, f"The values arrive in any order. p50 of [5, 1, 3] is 3. You returned {percentile([5, 1, 3], 50)}. Take the item from `ordered`, not from `values`."
assert percentile([7], 50) == 7, "With one value, every percentile is that value."
</script>
<div data-hint>95 in 100 of 20 requests is <code>95 * 20 / 100 = 19</code>. In general: <code>p * len(ordered) / 100</code>. <code>IndexError</code> means the rank is larger than the list: did you divide by 100, and use the length?</div>
<div data-hint>The 19th item is at index 18: <code>ordered[rank - 1]</code>.</div>
</py-cell>

A typical reply takes 4.33 seconds. One in twenty takes more than 10.38. One in a hundred takes more than 21.62. The mean, 5.02, gives no hint of the last two.

### Step 3: a report you can trust

A list of timings needs two decisions before any percentile.

- **[[Warm-up|warm-up]].** After a start, the first requests pay for things that happen once: opening connections, loading a model, filling a cache. In this run the first 20 of 120 are 4 seconds slower. Leave them out when you compare two versions. Report them on their own line too, because a user meets them after every deployment.
- **Failures.** A refusal comes back in 60 ms. Counted as a latency, it makes the service look quick. A timeout is a wait: that person sat there until the limit. So refusals are counted apart, and timeouts stay in at the limit, which is the least they waited.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="Where each request goes. A reply counts as its time. A timeout counts as the limit, or more. A refusal is only counted, not timed.">
  <text x="12" y="30" font-size="19">reply</text>
  <path class="ink" d="M96 24 L136 24 M127 18 L138 24 L127 30"/>
  <text x="150" y="30" font-size="19">its time</text>
  <text x="12" y="68" font-size="19">timed out</text>
  <path class="ink" d="M96 62 L136 62 M127 56 L138 62 L127 68"/>
  <text x="150" y="68" font-size="19">the limit, "or more"</text>
  <path class="ink hl" d="M148 76 Q230 82 326 75"/>
  <text x="12" y="106" font-size="19">refused</text>
  <path class="ink" d="M96 100 L136 100 M127 94 L138 100 L127 106"/>
  <text x="150" y="106" font-size="19">a count, not a time</text>
</svg>
</figure>

<py-cell id="s3-summary" title="Step 3 · summarise" uses="latency_sim">
<script type="text/x-python" data-part="starter">
def summarise(rows, warmup=0):
    kept = ____                                          # drop the first `warmup` rows
    waits = [r["total_ms"] for r in kept if ____]        # everybody who waited: replies and timeouts
    return {"sent": len(kept),
            "errors": sum(r["outcome"] == "error" for r in kept),
            "timeouts": sum(r["outcome"] == "timeout" for r in kept),
            "p50": percentile(waits, 50), "p95": percentile(waits, 95), "p99": percentile(waits, 99)}

# 120 requests after a restart. The client gives up after 15 s.
run = simulate(n=120, seed=4, slow_pct=4, cold=20, limit_ms=15_000)
print("with warm-up:   ", summarise(run))
print("without warm-up:", summarise(run, warmup=20))
</script>
<script type="text/x-python" data-part="solution">
def summarise(rows, warmup=0):
    kept = rows[warmup:]                                 # drop the first `warmup` rows
    waits = [r["total_ms"] for r in kept if r["outcome"] != "error"]        # everybody who waited
    return {"sent": len(kept),
            "errors": sum(r["outcome"] == "error" for r in kept),
            "timeouts": sum(r["outcome"] == "timeout" for r in kept),
            "p50": percentile(waits, 50), "p95": percentile(waits, 95), "p99": percentile(waits, 99)}

# 120 requests after a restart. The client gives up after 15 s.
run = simulate(n=120, seed=4, slow_pct=4, cold=20, limit_ms=15_000)
print("with warm-up:   ", summarise(run))
print("without warm-up:", summarise(run, warmup=20))
</script>
<script type="text/x-python" data-part="check">
_row = lambda o, ms: {"outcome": o, "total_ms": ms}
_rows = [_row("ok", 9_000)] * 2 + [_row("ok", 1_000)] * 5 + [_row("error", 60)] * 20 + [_row("timeout", 15_000)] * 4
_s = summarise(_rows, warmup=2)
assert _s["sent"] == 29, f"With warmup=2, 29 of the 31 rows are left. You kept {_s['sent']}. Cut the start off: rows[warmup:]."
assert _s["p50"] != 60, "p50 came out as 60 ms, the time of a refusal. A refused request did not wait for an answer. Leave out the rows whose outcome is 'error'."
assert _s["p95"] != 1_000, "p95 came out as 1 second, but four people waited 15 seconds and got nothing. A timeout is a wait. Keep every row whose outcome is not 'error'."
assert (_s["p50"], _s["p95"]) == (1_000, 15_000), f"Nine people waited: five for 1 s and four for 15 s. So p50 is 1000 and p95 is 15000. You returned {_s['p50']} and {_s['p95']}."
assert (_s["errors"], _s["timeouts"]) == (20, 4), "Keep the two counts as they were given."
assert summarise(_rows)["sent"] == 31, "With warmup=0 every row is kept. Use rows[warmup:]."
</script>
<div data-hint>A slice from <code>warmup</code> to the end: <code>rows[warmup:]</code>. <code>IndexError</code> in <code>percentile</code> means no row was left: <code>rows[:warmup]</code> keeps the warm-up and drops the rest.</div>
<div data-hint>Two of the three outcomes are waits, so test for the third: <code>r["outcome"] != "error"</code>.</div>
</py-cell>

Without the first 20, p95 is 8.12 seconds, not 10.24. If you had measured the old version warm and the new one cold, you would have rolled back a change that did nothing.

p99 is exactly 15,000 in both lines. That is the limit, not a latency. Read it as "15 seconds or more".

### Step 4: split before you look for a cause

Now the time to first token, one group at a time.

<py-cell id="s4-groups" title="Step 4 · by group" uses="latency_sim">
<script type="text/x-python" data-part="starter">
def by_group(rows, key, field):
    groups = {}
    for row in rows:
        if row[field] is not None:                       # a refused request has no first text
            groups.setdefault(____, []).append(____)     # which group? which number?
    return {name: {"n": len(v), "p50": percentile(v, 50), "p95": percentile(v, 95)}
            for name, v in groups.items()}

rows = simulate()
print("all prompts, p50 of first text:", percentile([r["ttft_ms"] for r in rows if r["ttft_ms"] is not None], 50))
for kind, line in by_group(rows, "kind", "ttft_ms").items():
    print(f"{kind:6}", line)
</script>
<script type="text/x-python" data-part="solution">
def by_group(rows, key, field):
    groups = {}
    for row in rows:
        if row[field] is not None:                       # a refused request has no first text
            groups.setdefault(row[key], []).append(row[field])
    return {name: {"n": len(v), "p50": percentile(v, 50), "p95": percentile(v, 95)}
            for name, v in groups.items()}

rows = simulate()
print("all prompts, p50 of first text:", percentile([r["ttft_ms"] for r in rows if r["ttft_ms"] is not None], 50))
for kind, line in by_group(rows, "kind", "ttft_ms").items():
    print(f"{kind:6}", line)
</script>
<script type="text/x-python" data-part="check">
_rows = [{"team": "a", "ms": 10}, {"team": "b", "ms": 500}, {"team": "a", "ms": 30}, {"team": "a", "ms": 20}, {"team": "b", "ms": None}]
try:
    _g = by_group(_rows, "team", "ms")
except (KeyError, TypeError) as e:
    raise AssertionError(f"by_group failed with {type(e).__name__}: {e}. key and field are variables that hold a column name: use row[key] and row[field], without quotes.")
assert set(_g) == {"a", "b"}, f"Expected one group per team, a and b. You made {list(_g)}. The group is row[key]."
assert _g["a"] == {"n": 3, "p50": 20, "p95": 30}, f"Team a has 10, 30 and 20, so n is 3, p50 is 20 and p95 is 30. You returned {_g['a']}."
assert _g["b"]["n"] == 1, "A row whose field is None must not be counted."
</script>
<div data-hint><code>key</code> holds the name of the column to group by, so the group of a row is <code>row[key]</code>.</div>
<div data-hint><code>groups.setdefault(row[key], []).append(row[field])</code>. <code>TypeError: '&lt;' not supported</code> means you appended the whole row, and rows cannot be sorted.</div>
</py-cell>

The overall p50 of 236 ms describes the short prompts, because they are 883 of the 985. The 102 long prompts have a p50 of 2,217 ms: ten times as long. If the users with long documents complain and your chart says 236 ms, both are right.

Split by what changes the work: prompt length, reply length, model, feature, region, cached or not. Start with the split you can act on.

## Break it

<break-it id="b1">

**Experiment 1: a shorter time limit.** Slow requests are hurting your p95. A teammate lowers the client's time limit from 30 seconds to 10. The dashboard is built from finished replies, because "a timeout has no latency".

<predict-q id="b1-p" kind="choice">

What happens to the p95 on that dashboard?

- <span data-correct>It gets better, and the service is worse for users</span>
- It gets worse, because more requests fail
- It stays the same

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the limit and the chart" uses="latency_sim">
<script type="text/x-python" data-part="starter">
for limit in (30_000, 10_000):
    rows = simulate(limit_ms=limit)                     # the same 1,000 requests both times
    finished = [r["total_ms"] for r in rows if r["outcome"] == "ok"]
    waited = [r["total_ms"] for r in rows if r["outcome"] != "error"]
    print(f"limit {limit // 1000:2} s   finished only: p95 {seconds(percentile(finished, 95))}"
          f"   everybody who waited: p95 {seconds(percentile(waited, 95))}"
          f"   got nothing: {len(waited) - len(finished)}")
</script>
</py-cell>

<div slot="why">

**It gets better: 10.38 seconds becomes 8.22.** Nobody was served faster. 55 people who used to get a slow answer now get none, and because they got none they left the chart.

This is survivorship: you measured only the requests that survived. The tighter the limit, the better the survivors look. With the timeouts kept in, p95 is 10.00, which is the limit itself, and that is the signal that the limit is cutting into real traffic.

The habit: never show a latency percentile without the count of failures from the same requests beside it. Google's book has the mirror image of this: errors served very quickly, counted as latency, "might result in misleading calculations".

</div>
</break-it>

<break-it id="b2">

**Experiment 2: average the percentiles.** Two servers each report their own p95. Server A handled 900 requests on a quiet machine. Server B handled 100 on a busy one. The dashboard shows the average of the two p95s: 15.51 seconds.

<predict-q id="b2-p" kind="choice">

What is the p95 of all the requests together?

- About the same, 15 seconds
- Higher
- <span data-correct>Much lower</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · two servers" uses="latency_sim">
<script type="text/x-python" data-part="starter">
a = [r["total_ms"] for r in simulate(900, seed=1, slow_pct=1) if r["outcome"] == "ok"]
b = [r["total_ms"] for r in simulate(100, seed=2, slow_pct=30) if r["outcome"] == "ok"]

pa, pb = percentile(a, 95), percentile(b, 95)
print(f"server A: {len(a)} replies, p95 {seconds(pa)}")
print(f"server B: {len(b)} replies, p95 {seconds(pb)}")
print("average of the two p95s:", seconds((pa + pb) / 2))
print("p95 of all replies:     ", seconds(percentile(a + b, 95)))
</script>
</py-cell>

<div slot="why">

**8.94 seconds.** The average said 15.51. A percentile is a position in one sorted list. Two positions from two lists do not tell you the position in the merged list, whatever weights you use. Prometheus's documentation says of averaged percentiles that it "yields statistically nonsensical values".

It can mislead in both directions. The fix is to combine the data and then take the percentile. Keeping every timing is one way. Go deeper builds the usual one: counts per bucket, which can be added.

And notice what the correct number hides: server B is in trouble, and the merged 8.94 looks calm. Merge for the user's view, split for the cause.

</div>
</break-it>

## In real models

What we expect to last:

- **Measure at the client.** The person's wait includes the network, your own code and the line at the provider. The provider's number leaves some of that out. Google's book: "client-side latency is often the more user-relevant metric".
- **Report two waits**, first text and whole reply, each as p50 and a high percentile, with the count of requests and of failures.
- **Say what you mean by each name.** vLLM is a widely used open program for serving models. Its docs warn: "Metric terminology is not standardized across benchmarking tools. When comparing results, use the measurement points and formulas rather than the metric names alone."
- **Compare like with like.** Same prompts, same reply lengths, same time of day, warm against warm.

<right-now checked="2026-12-26">

**The names you will meet.** Read on each project's pages on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| Name | Where | What it measures |
|---|---|---|
| TTFT | Anthropic's docs | "the time it takes for the model to generate the first token of the response, from when the prompt was sent" |
| TTFT | vLLM's benchmark client | "the time from sending a request to receiving its first streamed output" |
| `vllm:time_to_first_token_seconds` | vLLM's server metrics | The same idea, timed at the server: your network is not in it |
| ITL, inter-token latency | vLLM's benchmark client | "the time between consecutive streamed outputs" |
| TPOT, time per output token | vLLM's benchmark client | (end-to-end latency − TTFT) ÷ (output tokens − 1), once per request |
| `vllm:e2e_request_latency_seconds` | vLLM's server metrics | "End-to-end request latency" |
| Mean, Median, P99 | the report of `vllm bench serve` | Printed for TTFT, TPOT and ITL |

On the Anthropic page quoted here we found definitions and advice, and no table of measured speeds. This page gives none either. Your prompts, your region and your hour decide the number, so measure it.

Sources: [Anthropic: reducing latency](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency) · [vLLM: benchmark CLI](https://docs.vllm.ai/en/latest/benchmarking/cli/) · [vLLM: metrics](https://docs.vllm.ai/en/latest/design/metrics/)

</right-now>

**What to do with this as an engineer**

1. Wrap the client once, in one place, and log per request: sent time, first text, end, outcome, tokens in and out, model, feature, and which attempt it was.
2. Put p50 and p95 of the first text on the dashboard, with timeouts and refusals beside them.
3. Set a target in the form "95 in 100 first texts within X seconds, over 28 days". [Alerts worth waking up for](#/l/12-production/alerts-worth-waking-for) turns that into an alert.
4. Choose X from what people tolerate in your product, not from what the service happens to do today.
5. Before you compare two versions, run the old one twice. The difference between those two runs is your noise.

## Go deeper

### Two conventions for pace

The good request in step 1 wrote 21 tokens, showed its first text at 800 ms and ended at 1,300 ms. This course's rule for pace is the tokens divided by the time from the first text to the end: 21 ÷ 0.5 s = 42 tokens per second. vLLM's TPOT formula leaves out the first token, because its cost is in the TTFT: 500 ÷ 20 = 25 ms per token, which is 40 per second. On 21 tokens the two differ by 5%. On a reply of 5 tokens they differ by 25%. Neither is wrong. Mixing them in one comparison is.

A second trap: a streamed event may hold several tokens. Count events as if they were tokens and the pace comes out too low. Take the token count from the `usage` field of the finished reply.

For a duration, the bad end is the high one, so you watch p95. For a pace, the bad end is the low one. In the simulation the median pace is 60.0 tokens per second and **p5** is 42.2: one reader in twenty gets less. A "p95 of tokens per second" is the pace of the lucky ones.

### Why the tail grows with every call you add

An assistant that searches, reads and answers may call a model many times for one task. If the calls run one after another or all must finish, one slow call makes the task slow.

If a share `s` of calls is slow, and calls are independent (one being slow says nothing about the next), a task with `n` calls avoids all slow ones with chance (1 − s) multiplied by itself n times.

<py-cell id="d1-fanout" title="Exercise · the chance that a task meets a slow call">
<script type="text/x-python" data-part="starter">
def chance_of_slow(calls, slow_share):
    all_fast = ____                    # every one of the calls is fast
    return ____                        # at least one is slow

for calls in (1, 5, 10, 20):
    print(f"{calls:2} calls, 5 in 100 slow: {chance_of_slow(calls, 0.05):.0%} of tasks meet a slow call")
print(f"69 calls, 1 in 100 slow: {chance_of_slow(69, 0.01):.0%}")
</script>
<script type="text/x-python" data-part="solution">
def chance_of_slow(calls, slow_share):
    all_fast = (1 - slow_share) ** calls                    # every one of the calls is fast
    return 1 - all_fast                                     # at least one is slow

for calls in (1, 5, 10, 20):
    print(f"{calls:2} calls, 5 in 100 slow: {chance_of_slow(calls, 0.05):.0%} of tasks meet a slow call")
print(f"69 calls, 1 in 100 slow: {chance_of_slow(69, 0.01):.0%}")
</script>
<script type="text/x-python" data-part="check">
_c = chance_of_slow(10, 0.05)
assert abs(_c - 0.5) > 1e-6, "You multiplied 10 by 5%. Adding the shares counts a task with two slow calls twice, and with 30 calls it would give 150%. Work out the chance that ALL are fast, then take it from 1."
assert abs(_c - 0.05 ** 10) > 1e-9, "That is the chance that all ten calls are slow. One slow call is enough. Start from the chance that every call is fast: (1 - slow_share) ** calls."
assert abs(_c - 0.95 ** 10) > 1e-9, "That is the chance that every call is fast. Take it from 1."
assert abs(_c - 0.401263) < 1e-5, f"With 10 calls and 5 in 100 slow it should be about 0.401. You returned {_c}."
assert abs(chance_of_slow(1, 0.05) - 0.05) < 1e-12, "With one call the answer is the share itself."
</script>
<div data-hint>One call is fast with chance <code>1 - slow_share</code>. Two in a row: that number times itself.</div>
<div data-hint><code>(1 - slow_share) ** calls</code>, and the answer is 1 minus that.</div>
</py-cell>

With ten calls, 40% of tasks meet a call slower than the p95. The bad case of one call has become an ordinary case of the task. At 69 calls, half of all tasks meet a slower-than-p99 call. Google's book says the same of web pages: "the 99th percentile of one backend can easily become the median response of your frontend." A paper by Dean and Barroso, The Tail at Scale, is about building systems that stay responsive in spite of this.

The formula stops working when slowness is shared. In a busy hour all ten calls are slow together, so in good hours few tasks suffer and in bad ones nearly all do. Measure the task, not only the call.

### Buckets you can add

Keeping every timing is exact and gets large. Most monitoring systems keep a [[histogram]] instead: fixed ranges, and a count for each. Counts from two servers can be added, which is what experiment 2 needed. The price is precision: you learn which range holds the percentile, not the exact value.

<py-cell id="d2-buckets" title="Exercise · a percentile from counts" uses="latency_sim">
<script type="text/x-python" data-part="starter">
import math
BOUNDS = [250, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000]     # upper ends, in ms. Each is double the last

def to_histogram(values):
    counts = [0] * len(BOUNDS)
    for v in values:
        counts[next(i for i, top in enumerate(BOUNDS) if v <= top)] += 1
    return counts

def merge(h1, h2):
    return ____                                          # one list, bucket by bucket

def bucket_of(counts, p):
    rank = max(1, math.ceil(p * sum(counts) / 100))
    seen = 0
    for i, count in enumerate(counts):
        seen += count
        if ____:                                         # has the running count reached the rank?
            return (BOUNDS[i - 1] if i else 0, BOUNDS[i])

a = [r["total_ms"] for r in simulate(900, seed=1, slow_pct=1) if r["outcome"] == "ok"]
b = [r["total_ms"] for r in simulate(100, seed=2, slow_pct=30) if r["outcome"] == "ok"]
both = merge(to_histogram(a), to_histogram(b))
print(both)
print("p95 is between", bucket_of(both, 95), "ms. From the raw timings:", percentile(a + b, 95))
</script>
<script type="text/x-python" data-part="solution">
import math
BOUNDS = [250, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000]     # upper ends, in ms. Each is double the last

def to_histogram(values):
    counts = [0] * len(BOUNDS)
    for v in values:
        counts[next(i for i, top in enumerate(BOUNDS) if v <= top)] += 1
    return counts

def merge(h1, h2):
    return [x + y for x, y in zip(h1, h2)]               # one list, bucket by bucket

def bucket_of(counts, p):
    rank = max(1, math.ceil(p * sum(counts) / 100))
    seen = 0
    for i, count in enumerate(counts):
        seen += count
        if seen >= rank:                                 # has the running count reached the rank?
            return (BOUNDS[i - 1] if i else 0, BOUNDS[i])

a = [r["total_ms"] for r in simulate(900, seed=1, slow_pct=1) if r["outcome"] == "ok"]
b = [r["total_ms"] for r in simulate(100, seed=2, slow_pct=30) if r["outcome"] == "ok"]
both = merge(to_histogram(a), to_histogram(b))
print(both)
print("p95 is between", bucket_of(both, 95), "ms. From the raw timings:", percentile(a + b, 95))
</script>
<script type="text/x-python" data-part="check">
_m = merge([1, 2, 0], [3, 0, 5])
assert len(_m) == 3, f"merge should return one count per bucket. For two lists of 3 you returned {len(_m)} numbers: h1 + h2 joins the lists end to end. Add them pair by pair."
assert list(_m) == [4, 2, 5], f"merge([1, 2, 0], [3, 0, 5]) should be [4, 2, 5]. You returned {_m}."
_h = [0, 50, 45, 5, 0, 0, 0, 0, 0]
assert bucket_of(_h, 50) == (250, 500), f"Of 100 timings, 50 are in the second bucket, so number 50 is in it: (250, 500). You returned {bucket_of(_h, 50)}. Use seen >= rank: the bucket that REACHES the rank holds it."
assert bucket_of(_h, 95) == (500, 1000), f"Number 95 is the last one in the third bucket: (500, 1000). You returned {bucket_of(_h, 95)}."
assert bucket_of(_h, 99) == (1000, 2000), f"Number 99 is in the fourth bucket. You returned {bucket_of(_h, 99)}."
</script>
<div data-hint><code>[x + y for x, y in zip(h1, h2)]</code>. <code>IndexError</code> means you wrote <code>h1 + h2</code>, which joins two lists end to end.</div>
<div data-hint>The percentile is in the first bucket where the running count reaches the rank: <code>seen >= rank</code>.</div>
</py-cell>

The true value, 8,944 ms, is inside the bucket from 8,000 to 16,000. That is all the histogram can say. A tool that shows "p95 = 11.3 s" from such a bucket has drawn a straight line inside it. Prometheus's docs: "Error is limited by the width of the bucket the quantile is located in." So put narrow buckets around your target. If the target is 10 seconds, make 10,000 a boundary, and "how many were within target" becomes an exact count.

Buckets that double, as here, cover a wide span with few counts. Google's book suggests boundaries that grow by "factors of roughly 3".

### How many requests do you need?

Each run below draws new simulated requests from the same service. Nothing about the service changes.

<py-cell id="d3-noise" title="The same service, measured forty times" uses="latency_sim">
<script type="text/x-python" data-part="starter">
for n in (20, 100, 1000):
    p95s = [percentile([r["total_ms"] for r in simulate(n, seed=s) if r["outcome"] == "ok"], 95) for s in range(40)]
    print(f"{n:5} requests per run: p95 from {seconds(min(p95s))} to {seconds(max(p95s))}")
</script>
</py-cell>

With 20 requests, p95 came out anywhere from 6.63 to 23.28 seconds. With 100, from 8.27 to 20.79. With 1,000, from 9.44 to 14.55, and that is still a wide range. The reason is that a percentile rests on the few requests around it. With 100 requests, only five are slower than p95. With 1,000, fifty are.

A rule of thumb (ours): count the requests *beyond* the percentile. Under ten, do not report it. With a hundred beyond it, it begins to be steady. For p99 that means 1,000 requests as a minimum and 10,000 for comfort. In a load test you can buy them. On a quiet feature, use a longer window or a lower percentile.

### The polite client that hides an outage

A simple load test sends a request, waits for the reply, then sends the next. This server answers in 100 ms, and once, for ten seconds, it freezes.

<py-cell id="d4-polite" title="One frozen server, two clients" uses="latency_sim">
<script type="text/x-python" data-part="starter">
def freeze_test(waits_for_reply):
    waits, now = [], 0
    while now < 60_000:                                       # a test of one minute
        starts = 40_000 if 30_000 <= now < 40_000 else now    # frozen from second 30 to second 40
        done = starts + 100
        waits.append(done - now)
        now = done if waits_for_reply else now + 100          # next after the reply, or every 100 ms
    return waits

for name, polite in (("waits for each reply", True), ("sends every 100 ms  ", False)):
    w = freeze_test(polite)
    print(name, len(w), "requests, over 1 s:", sum(x > 1000 for x in w), "  p95", percentile(w, 95), "ms   p99", percentile(w, 99), "ms")
</script>
</py-cell>

The client that waits reports a p99 of 100 ms. The server was dead for a sixth of the test, and only one request saw it, because the client stopped asking while it was stuck. The client that sends on a schedule, as real users do, reports a p95 of 7,100 ms: 91 people waited over a second.

This mistake has a name, [[coordinated omission]]. The fix is to send on a schedule and to count each wait from the moment the request was *due*. If your test tool keeps a fixed number of connections busy, find out which of the two it does. [Load testing](#/l/12-production/load-testing) uses this.

### Time something real

Everything above was simulated. This cell times real work on your device: a small Python function that yields words. Like a cold service, it builds a table on its first request.

<py-cell id="d5-real" title="Real timing, in this page" uses="latency_sim" needs="s1-measure">
<script type="text/x-python" data-part="starter">
import time

table = {}
def write(words=40):
    if not table:                                    # only the first request pays for this
        for i in range(200_000):
            table[i] = i * i % 97
    yield {"type": "start"}
    for i in range(words):
        sum(table[(i * k) % 200_000] for k in range(400))      # some work for each word
        yield {"type": "text", "tokens": 1}
    yield {"type": "end"}

clock = lambda: time.perf_counter() * 1000           # a real clock, in milliseconds
runs = [measure(write, clock) for _ in range(200)]
print(f"first request: {runs[0]['total_ms']:.1f} ms in all")
rest = [r["total_ms"] for r in runs[1:]]
print(f"the other 199: p50 {percentile(rest, 50):.2f} ms   p95 {percentile(rest, 95):.2f} ms   slowest {max(rest):.2f} ms")
</script>
</py-cell>

Your numbers are yours, so none are printed here. Run it three times. The first request should stand out every time, and the slowest of the rest should jump around: a browser tab shares its machine with everything else you have open.

The clock matters. `time.perf_counter()` only moves forward. `time.time()` is the wall clock, which the system may correct while you measure, and a correction shows up as a latency that is wrong or even negative. A browser also rounds its clock, so do not trust differences much under a millisecond here.

### What moves which number

| You see | Likely cause | Look at |
|---|---|---|
| First text p95 up, p50 flat | Some requests meet a line, a rate limit or a retry inside your client | Attempts per request, time of day |
| First text p50 up | Every prompt grew, or a cache stopped matching | Input tokens and cached tokens per request |
| Total up, first text flat | Replies got longer, or the pace fell | Output tokens, then tokens per second |
| First text of a thinking model very late | The model writes its reasoning first | The time of the first *visible* text, on its own line |
| Everything up after a deployment, then down | Warm-up | The same chart without the first minutes |
| p99 sits exactly on a round number | It is your time limit | The count of timeouts |

A retry belongs in this table twice. If your client retries inside itself, the person's wait is the sum of the attempts and the pauses. Time the whole operation for the user's view, and each attempt for the cause.

### Trade-offs

- **A shorter limit against lost answers.** Set the limit from the length of healthy replies, not from the target. In the simulation a healthy 400-token reply at 40 tokens a second needs 10 seconds of writing alone, so a 10-second limit cuts it.
- **Asking twice.** Sending a second copy when the first is slow, and taking the winner, shortens the tail. With a model you may pay for both, and the second lands on a service that may be slow because it is full.
- **Throughput against latency.** A server that handles more requests together does more work per second and may make each one wait longer. [Continuous batching](#/l/7-inference/continuous-batching) explains why.
- **Detail against cost of storage.** Splitting by model, feature, region and customer multiplies the histograms. Keep raw rows for a short time and coarse histograms for a long one.

### Common bugs

| Bug | How it shows | Fix |
|---|---|---|
| The clock starts after the connection opens | Your number is lower than what users report | Start it before anything else, as in step 1 |
| First byte counted as first text | A TTFT that stays low while the screen is empty | Wait for the first text event |
| Failures dropped | p95 improves during an outage | Show failures beside every percentile |
| Percentiles averaged over servers or minutes | A number no user had | Add histograms, or merge the raw rows |
| p99 from 50 requests | It jumps with every run | Show `n`. Under 100 rows, p99 is the slowest one |
| New version measured cold, old one warm | A false regression | Warm both, or drop the same number of rows |
| The average reply length changed between tests | "The new model is slower" | Compare the pace, or fix the reply length |

### Harder exercises

1. Add an `attempts` list to `measure` so that it covers a client that retries: total time for the user, time per attempt, and time spent sleeping between attempts. Test it with `REFUSED_PLAN` followed by `GOOD_PLAN` and a pause of 1,000 ms. The user's total should be 2,360 ms.
2. Change the forty-runs cell ("The same service, measured forty times") to print the spread of p50 as well. Why is it so much steadier? Look at how many requests lie near it.
3. In the exercise on the chance of a slow call, the calls are independent. Simulate a service where a busy hour makes every call slow, with 5 in 100 calls slow overall. What share of ten-call tasks meets a slow call now?
4. Change the last cell to use the time to first text. Is the resolution of your browser's clock good enough?
5. Write the test that would have caught experiment 1: given a list of rows, it fails when timeouts rise by more than one request in 100 against the previous run.

### Interview questions

**Your p95 improved by 20% after a release. What do you check before you celebrate?**
The count of requests and of failures in the same window, since dropped timeouts improve p95. Then whether the mix changed: shorter replies, fewer long prompts, more cache hits. Then whether both measurements were warm and cover the same hours.

**Why not alert on the average?**
A few very slow requests move it little. In this lesson's simulation, removing the busy moments took p99 from 21.6 to 9.3 seconds and the mean only from 5.0 to 4.4. The average is right for capacity, because average times count is total work.

**Ten servers each report a p99. How do you get the p99 of the service?**
Not from those ten numbers. Merge histograms with the same boundaries by adding counts, or merge raw timings, then take the percentile.

**Time to first token is good and users say it is slow. How can both be true?**
The first token may not be visible: a `start` event or hidden reasoning. The pace after it may be low, or the stream may stall in the middle. The number may be timed at the server, without the network. Or the complaints come from a group, such as long prompts, that the overall percentile hides.

**How would you measure two models fairly for latency?**
The same prompts from real traffic, sent on a schedule and interleaved so that both meet the same busy moments. Drop warm-up for both. Report first text and pace apart, because replies differ in length. Give `n`, failures and p50 and p95, and repeat one model to see the noise.

**An agent makes 12 model calls per task. Each call meets its target 95% of the time. Is that good enough?**
If calls are independent, 1 − 0.95¹² = 46% of tasks contain a call that misses it. Set the target on the task and work back, cut the number of calls, or run them at the same time.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="19th">

You have 20 timings, sorted from fastest. Which one is p95, and why should you not lean on it?

<div slot="answer">

The 19th: 95 × 20 ÷ 100 = 19. Only one request is beyond it, so one more slow request changes it. In the simulation, p95 from 20 requests came out anywhere between 6.63 and 23.28 seconds for the same service.

</div>
</recall-q>
<recall-q id="r2">

In a latency report, what do you do with a refused request, and what with a timeout? Why the difference?

<div slot="answer">

Count refusals apart: they come back in milliseconds and would make the service look fast. Keep timeouts in, at the limit: a person waited at least that long. Leave them out and a shorter limit makes p95 look better while more people get nothing.

</div>
</recall-q>
<recall-q id="r3">

Two servers report p95s of 8 and 23 seconds. What is the p95 of the service?

<div slot="answer">

You cannot tell from those two numbers. A percentile is a position in one sorted list. Merge the timings, or add histograms with the same boundaries, and take it from the result.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="google-sre-monitoring,google-sre-slos,vllm-benchmark-latency-metrics,vllm-metrics-design,prometheus-histograms,tail-at-scale,anthropic-reducing-latency"></res-list>
