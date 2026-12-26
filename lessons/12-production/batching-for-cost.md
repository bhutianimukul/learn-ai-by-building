---
id: 12-production/batching-for-cost
title: Save 3: batching
build: A night job that sends 2,000 requests at half price, matches the answers by id, and still delivers by 08:00 when the vendor is slow.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["token-pricing"]
widget: batching-for-cost
sources:
  - Anthropic, Batch processing | https://platform.claude.com/docs/en/build-with-claude/batch-processing | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - Anthropic, Rate limits | https://platform.claude.com/docs/en/api/rate-limits | opened 2026-12-26
  - OpenAI, Batch API | https://developers.openai.com/api/docs/guides/batch | opened 2026-12-26
  - OpenAI, Background mode | https://developers.openai.com/api/docs/guides/background | opened 2026-12-26
  - OpenAI, Pricing | https://developers.openai.com/api/docs/pricing | opened 2026-12-26
  - Google, Gemini Batch API | https://aistudio.google.com/docs/batch-api | opened 2026-12-26
---

Some of your model calls have a person waiting. Others do not: tags on yesterday's tickets, summaries of calls, the judge that grades a sample. For those, the large vendors sell the same tokens at half price through a [[batch API|batch-api]]. You send a list, and you collect the answers later.

The code change is small. The hard part is the word "later". You build a job that takes the discount and still finishes on time.

### What runs on this page

The batch service here is a **simulation**. No model runs, and the summaries are stand-ins. Its rules follow Anthropic's docs. Its waiting times are invented, in three kinds of night: quiet, busy and jammed. The volumes are invented too. The prices are real, from the vendors' pages on 26 December 2026.

## Predict

One day of a support product, at full price:

| Job | Requests | Cost | Answer may take |
|---|---|---|---|
| Chat replies | 20,000 | $220.00 | seconds |
| Drafts for agents | 8,000 | $68.00 | 20 minutes |
| Tags on tickets | 60,000 | $6.60 | 10 hours |
| Call summaries | 2,000 | $44.00 | 10 hours |
| Judging a sample | 5,000 | $120.00 | 2 days |

<predict-q id="p-bill" kind="number" answer="19" tolerance="1.1">

A batch costs half. You move every job that can wait for hours. By how many percent does the whole bill fall?

<div slot="reveal">

**18.6%.** Three jobs can wait: 6.60 + 44 + 120 = $170.60. Half of that is $85.30, out of $458.60.

The job with the most requests saves $3.30 a day. The judge, with a twelfth of its requests, saves $60. Look at dollars, not at request counts.

</div>
</predict-q>

## Play

2,000 call summaries are sent at 22:00. Somebody opens them at 08:00.

1. Start with a **busy** night and **keep waiting**. How much work is finished at 23:00, and when can you read it?
2. Switch to **cancel, and do the rest live**. What does being on time cost?
3. Choose **jammed**. How much of the discount is left?

<batch-night id="night"></batch-night>

The player follows the night you picked.

<flow-player flow="batch-run" input-from="#night" title="One batch, from sending to storing"></flow-player>

## The idea

A batch is a list of ordinary requests. Each has an id that **you** choose, the `custom_id`. The vendor runs them when it has room, and that freedom is what you sell for the discount.

**1. The whole batch ends, or nothing is readable.** You can read results "when all messages have completed or after 24 hours, whichever comes first". In the busy night, 99 of 100 requests finish within about two hours. The last one holds back all 2,000.

**2. Later has no promise.** Anthropic writes that most batches finish within 1 hour. What it commits to is an end after 24 hours, finished or not. Requests that did not get a turn come back as *expired*. So plan with 24 hours, and enjoy the one.

**3. Cancelling is a tool.** A cancelled batch ends, and gives you the results that were already done. The rest you send as normal requests, at full price. The last moment to do so is the deadline minus the time the live run needs.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="A time line from 22:00 to 08:00. The batch runs until 07:30, the last moment. Then cancel, collect, and run the rest live until 08:00. Half price before 07:30, full price after it.">
  <path class="ink" d="M20 70 L436 70"/>
  <path class="ink" d="M20 58 L20 82 M436 58 L436 82"/>
  <path class="ink hl" d="M352 46 L352 94"/>
  <text x="8" y="48" font-size="17">22:00</text>
  <text x="404" y="48" font-size="17">08:00</text>
  <text x="318" y="36" font-size="17">07:30</text>
  <text x="96" y="60" font-size="18">batch, half price</text>
  <text x="364" y="112" font-size="18">live</text>
  <text x="186" y="118" font-size="18">cancel and collect</text>
  <path class="ink" d="M316 108 Q338 104 346 96 M335 96 L347 94 L346 106"/>
  <text x="8" y="156" font-size="18">last moment = deadline − live run − a margin</text>
  <text x="8" y="180" font-size="16" class="soft">the discount is a bonus. the deadline is the plan.</text>
</svg>
</figure>

You know this from night jobs: a batch window, and a plan for when it is missed. The comparison stops at control. You cannot add workers to this queue.

A batch answers each request in one of four ways:

| Result | Meaning | Billed | You do |
|---|---|---|---|
| `succeeded` | There is an answer | Yes, half | Store it |
| `errored` | Bad request, or a fault at the vendor | No | Fix the bad one, repeat the other |
| `canceled` | You stopped the batch first | No | Send it again |
| `expired` | 24 hours were over | No | Send it again |

<predict-q id="p-moment" kind="choice">

Your night job has 30,000 requests. Live, you can do 200 a minute. Results are needed at 08:00. You allow no extra margin. When is the last moment to cancel?

- 07:30, as on this page
- <span data-correct>05:30</span>
- 08:00

<div slot="reveal">

**05:30.** 30,000 ÷ 200 = 150 minutes, if nothing has finished by then. The larger the job, the earlier plan B starts. With 300,000 requests it would take 25 hours, and there is no plan B. Then send the batch a day earlier.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**.

### Step 1: what can move?

<py-cell id="s1-bill" title="Step 1 · the bill, before and after" uses="batch_desk">
<script type="text/x-python" data-part="starter">
def day_cost(job, moved):
    dollars_in, dollars_out = job["price"]                          # per million tokens
    full = job["requests"] * (job["in"] * dollars_in + job["out"] * dollars_out) / 1e6
    return ____                                                     # half price if it moved

def can_move(job):
    return ____                                                     # 2 hours: time to try, and still do it live

before = sum(day_cost(job, False) for job in JOBS)
after = sum(day_cost(job, can_move(job)) for job in JOBS)
for job in JOBS:
    print(f"{job['name']:18} ${day_cost(job, False):7.2f}   {'batch' if can_move(job) else 'live'}")
print(f"${before:.2f} -> ${after:.2f}, {1 - after / before:.1%} less")
</script>
<script type="text/x-python" data-part="solution">
def day_cost(job, moved):
    dollars_in, dollars_out = job["price"]                          # per million tokens
    full = job["requests"] * (job["in"] * dollars_in + job["out"] * dollars_out) / 1e6
    return full / 2 if moved else full                              # half price if it moved

def can_move(job):
    return job["wait_hours"] >= 2                                   # 2 hours: time to try, and still do it live

before = sum(day_cost(job, False) for job in JOBS)
after = sum(day_cost(job, can_move(job)) for job in JOBS)
for job in JOBS:
    print(f"{job['name']:18} ${day_cost(job, False):7.2f}   {'batch' if can_move(job) else 'live'}")
print(f"${before:.2f} -> ${after:.2f}, {1 - after / before:.1%} less")
</script>
<script type="text/x-python" data-part="check">
_j = {"name": "t", "requests": 1000, "in": 1000, "out": 100, "price": (2, 10), "wait_hours": 0.3}
assert abs(day_cost(_j, False) - 3) < 1e-9, f"1,000 requests of 1,000 in and 100 out cost $3 live. Yours: {day_cost(_j, False)}. Halve only when moved is True."
assert abs(day_cost(_j, True) - 1.5) < 1e-9, f"In a batch both input and output are half price: $1.50. Yours: {day_cost(_j, True)}."
assert not can_move(_j), "This answer may take 0.3 hours, and you moved it. A batch can take far longer. Ask for at least 2 hours."
assert can_move({**_j, "wait_hours": 10}) and can_move({**_j, "wait_hours": 2}), "A job that may wait 2 hours or more can move. Compare job['wait_hours'] with 2."
</script>
<div data-hint>Both input and output are half price, so halve the whole sum.</div>
<div data-hint><code>full / 2 if moved else full</code>, and <code>job["wait_hours"] &gt;= 2</code>.</div>
</py-cell>

The largest job stays where it is. For chat, look at [routing](#/l/12-production/routing-cheap-and-strong) and [caching](#/l/12-production/prompt-and-semantic-caching) instead.

### Step 2: cut the list

A batch has two limits: a number of requests and a number of bytes. Whichever comes first ends it.

<py-cell id="s2-cut" title="Step 2 · two limits" uses="batch_desk">
<script type="text/x-python" data-part="starter">
def cut(sizes, max_requests, max_bytes):
    """sizes: bytes of each request. Returns how many requests go into each batch."""
    batches, count, total = [], 0, 0
    for size in sizes:
        if count and (____ or ____):               # this one does not fit any more
            batches.append(count)
            count, total = 0, 0
        count, total = count + 1, total + size
    if count:
        batches.append(count)                      # the last one is rarely full
    return batches

tickets = [4500] * 60000                           # 60,000 tickets, 4,500 bytes each
print("100,000 requests or 256 MB:", cut(tickets, 100_000, 256_000_000))
print(" 50,000 requests or 200 MB:", cut(tickets, 50_000, 200_000_000))
</script>
<script type="text/x-python" data-part="solution">
def cut(sizes, max_requests, max_bytes):
    """sizes: bytes of each request. Returns how many requests go into each batch."""
    batches, count, total = [], 0, 0
    for size in sizes:
        if count and (count == max_requests or total + size > max_bytes):
            batches.append(count)
            count, total = 0, 0
        count, total = count + 1, total + size
    if count:
        batches.append(count)                      # the last one is rarely full
    return batches

tickets = [4500] * 60000                           # 60,000 tickets, 4,500 bytes each
print("100,000 requests or 256 MB:", cut(tickets, 100_000, 256_000_000))
print(" 50,000 requests or 200 MB:", cut(tickets, 50_000, 200_000_000))
</script>
<script type="text/x-python" data-part="check">
assert cut([1] * 7, 3, 100) == [3, 3, 1], f"7 small requests, 3 per batch, make [3, 3, 1]. Yours: {cut([1] * 7, 3, 100)}. A batch is full when count == max_requests."
_g = cut([40, 40, 40], 10, 100)
assert _g != [3], "Three requests of 40 bytes went into a batch of at most 100. Test the bytes as well."
assert _g == [2, 1], f"Three requests of 40 bytes with a limit of 100 make [2, 1]. Yours: {_g}. Ask whether the total INCLUDING this request is too large."
assert cut([50, 50], 10, 100) == [2], "Exactly 100 bytes still fit. Use >, not >=."
</script>
<div data-hint>For the bytes, look ahead: what would the total be with this request in it?</div>
<div data-hint><code>count == max_requests or total + size &gt; max_bytes</code></div>
</py-cell>

Here the bytes decide, not the number. For long documents this is normal.

### Step 3: match and sort

The results come in the order in which they were finished. This is one line of the real format:

```
{"custom_id": "call-0007", "result": {"type": "errored", "error": {"type": "error",
   "error": {"type": "invalid_request_error", "message": "..."}}}}
```

<py-cell id="s3-sort" title="Step 3 · good, again, or fix" uses="batch_desk">
<script type="text/x-python" data-part="starter">
def sort_results(requests, lines):
    by_id = ____                                             # {custom_id: result}
    done, again, fix = {}, [], []
    for request in requests:                                 # walk over what you ASKED
        name = request["custom_id"]
        result = by_id.get(name, {"type": "missing"})
        if result["type"] == "succeeded":
            done[name] = result["message"]["content"][0]["text"]
        elif ____:                                           # it would fail in the same way again
            fix.append(name)
        else:
            again.append(name)
    return done, again, fix

requests = call_requests()                                   # 2,000 calls. Three of them have no text
service = Service("quiet", 0)
lines = service.results(service.submit(requests), now=60)
print("first lines that came back:", [line["custom_id"] for line in lines[:4]])
done, again, fix = sort_results(requests, lines)
print(len(done), "done,", len(again), "to send again,", "to fix:", fix)
</script>
<script type="text/x-python" data-part="solution">
def sort_results(requests, lines):
    by_id = {line["custom_id"]: line["result"] for line in lines}
    done, again, fix = {}, [], []
    for request in requests:                                 # walk over what you ASKED
        name = request["custom_id"]
        result = by_id.get(name, {"type": "missing"})
        if result["type"] == "succeeded":
            done[name] = result["message"]["content"][0]["text"]
        elif result["type"] == "errored" and result["error"]["error"]["type"] == "invalid_request_error":
            fix.append(name)
        else:
            again.append(name)
    return done, again, fix

requests = call_requests()                                   # 2,000 calls. Three of them have no text
service = Service("quiet", 0)
lines = service.results(service.submit(requests), now=60)
print("first lines that came back:", [line["custom_id"] for line in lines[:4]])
done, again, fix = sort_results(requests, lines)
print(len(done), "done,", len(again), "to send again,", "to fix:", fix)
</script>
<script type="text/x-python" data-part="check">
def _line(name, kind, error=None):
    r = {"type": kind}
    if kind == "succeeded": r["message"] = {"content": [{"type": "text", "text": "T" + name}]}
    if error: r["error"] = {"type": "error", "error": {"type": error, "message": ""}}
    return {"custom_id": name, "result": r}
_req = [{"custom_id": n} for n in "abcdef"]
_out = [_line("d", "expired"), _line("b", "errored", "api_error"), _line("a", "succeeded"), _line("c", "errored", "invalid_request_error"), _line("e", "canceled")]
_d, _a, _f = sort_results(_req, _out)
assert _d == {"a": "Ta"}, f"Only request a has an answer, 'Ta'. Yours: {_d}. Build by_id from line['custom_id'] and line['result']."
assert "b" not in _f, "Request b failed with api_error, a fault at the vendor. Sending it again can work. Only invalid_request_error belongs in fix."
assert _f == ["c"], f"Request c is invalid and will fail every time, so it belongs in fix. Yours: {_f}."
assert _a == ["b", "d", "e", "f"], f"To send again: b (vendor fault), d (expired), e (canceled), f (no line at all). Yours: {_a}."
</script>
<div data-hint>An error at the vendor may go away. An error in your request does not. Look at the inner <code>type</code>.</div>
<div data-hint><code>result["type"] == "errored" and result["error"]["error"]["type"] == "invalid_request_error"</code></div>
</py-cell>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="You sent a, b, c. Back came c, a, b. Join by id, not by line number.">
  <text x="14" y="28" font-size="18">sent</text><text x="180" y="28" font-size="18">came back</text>
  <text x="28" y="62" font-size="20">a</text><text x="28" y="96" font-size="20">b</text><text x="28" y="130" font-size="20">c</text>
  <text x="200" y="62" font-size="20">c</text><text x="200" y="96" font-size="20">a</text><text x="200" y="130" font-size="20">b</text>
  <path class="ink hl" d="M46 56 L190 90 M46 90 L190 124 M46 124 L190 58"/>
  <text x="14" y="172" font-size="18">follow the id, not the line</text>
</svg>
</figure>

The loop walks over what you asked, not over what came back. A request without a line would otherwise disappear without an error.

Three calls have an empty text. The vendor checks requests while the batch runs, so you hear about such a mistake at the end. If the mistake is in your template, all 2,000 come back like this. Send **one** request live first.

### Step 4: a night with a deadline

<py-cell id="s4-night" title="Step 4 · on time, whatever the vendor does" uses="batch_desk">
<script type="text/x-python" data-part="starter">
def one_night(service, requests, needed, per_minute=100, margin=10):
    """Minutes after sending. Returns (minute when all is there, dollars, how many went live)."""
    last_moment = ____                                       # the whole job must still fit, live
    name, now = service.submit(requests), 0
    while not service.ended(name, now):
        if now >= last_moment:
            service.cancel(name, now)
        else:
            now += 10                                        # look again in 10 minutes
    done, again, fix = sort_out(requests, service.results(name, now))
    dollars = ____                                           # LIVE_COST is one summary at full price
    return now + math.ceil(len(again) / per_minute), dollars, len(again)

calls = [r for r in call_requests() if r["params"]["messages"][0]["content"]]        # empty ones out first
print(f"all live: ${len(calls) * LIVE_COST:.2f}")
for kind in ("quiet", "busy", "jammed"):
    minute, dollars, live = one_night(Service(kind, 0), calls, needed=600)
    print(f"{kind:7} ready after {minute} of 600 minutes, ${dollars:.2f}, {live} live")
</script>
<script type="text/x-python" data-part="solution">
def one_night(service, requests, needed, per_minute=100, margin=10):
    """Minutes after sending. Returns (minute when all is there, dollars, how many went live)."""
    last_moment = needed - math.ceil(len(requests) / per_minute) - margin
    name, now = service.submit(requests), 0
    while not service.ended(name, now):
        if now >= last_moment:
            service.cancel(name, now)
        else:
            now += 10                                        # look again in 10 minutes
    done, again, fix = sort_out(requests, service.results(name, now))
    dollars = len(done) * LIVE_COST / 2 + len(again) * LIVE_COST
    return now + math.ceil(len(again) / per_minute), dollars, len(again)

calls = [r for r in call_requests() if r["params"]["messages"][0]["content"]]        # empty ones out first
print(f"all live: ${len(calls) * LIVE_COST:.2f}")
for kind in ("quiet", "busy", "jammed"):
    minute, dollars, live = one_night(Service(kind, 0), calls, needed=600)
    print(f"{kind:7} ready after {minute} of 600 minutes, ${dollars:.2f}, {live} live")
</script>
<script type="text/x-python" data-part="check">
class _Spy(Service):
    def cancel(self, name, now):
        self.cut = now
        super().cancel(name, now)
_s = _Spy("jammed", 1)
_m, _d, _l = one_night(_s, calls, 600)
assert _m <= 600, f"On a jammed night everything was there after {_m} minutes, and it was needed after 600. Leave time for the live run: subtract len(requests) / per_minute and the margin."
assert _s.cut == 570, f"1,997 calls at 100 a minute need 20 minutes, plus 10 of margin. So cancel at 570. Yours: {_s.cut}."
assert abs(_d - (len(calls) + _l) * LIVE_COST / 2) < 1e-6, f"Answers from the batch cost half, those done live cost all of LIVE_COST. {len(calls) - _l} and {_l} make ${(len(calls) + _l) * LIVE_COST / 2:.2f}. Yours: ${_d:.2f}."
_s = _Spy("jammed", 1)
one_night(_s, calls, 900, per_minute=20)
assert _s.cut == 790, f"At 20 a minute the live run takes 100 minutes, so with 900 minutes cancel at 790. Yours: {_s.cut}. Use per_minute, needed and margin, not fixed numbers."
</script>
<div data-hint>Assume the worst: at the last moment nothing has finished, and every request must run live.</div>
<div data-hint><code>needed - math.ceil(len(requests) / per_minute) - margin</code>, and <code>len(done) * LIVE_COST / 2 + len(again) * LIVE_COST</code>.</div>
</py-cell>

Read the busy night. It is on time, and costs a few cents more than the quiet one. The jammed night costs $38.75 on average over 100 nights, against $44 live. You kept a small part of the discount, and nobody noticed anything at 08:00.

Our service cancels at once. A real one may need a while: OpenAI's page says up to 10 minutes. The margin is there for that.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 210" role="img" aria-label="Average cost of a night: all live 44 dollars, quiet 22.08, busy 22.18, jammed 38.75. All of them are ready at 08:00.">
  <text x="12" y="30" font-size="19">one night, on time</text>
  <text x="12" y="70" font-size="18">quiet</text><text x="190" y="70" font-size="18">$22.08</text>
  <text x="12" y="100" font-size="18">busy</text><text x="190" y="100" font-size="18">$22.18</text>
  <text x="12" y="130" font-size="18">jammed</text><text x="190" y="130" font-size="18">$38.75</text>
  <path class="ink" d="M10 142 L262 142"/>
  <text x="12" y="168" font-size="18">all live</text><text x="190" y="168" font-size="18">$44.00</text>
  <path class="ink hl" d="M186 107 Q216 112 248 106"/>
  <text x="12" y="198" font-size="15" class="soft">means of 100 simulated nights</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: match by position.** 2,000 requests went out and 2,000 lines came back. A colleague joins them with `zip`. In a test with two requests it worked.

<predict-q id="b1-p" kind="choice">

How many of the 2,000 lines land on the wrong call?

- A few, at the end
- About half
- <span data-correct>Nearly all</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · zip" uses="batch_desk">
<script type="text/x-python" data-part="starter">
def on_the_wrong_call(n, seed):
    requests, service = call_requests(n), Service("quiet", seed)
    lines = service.results(service.submit(requests), now=1440)
    return sum(r["custom_id"] != line["custom_id"] for r, line in zip(requests, lines))

print("2,000 requests:", on_the_wrong_call(2000, 0), "on the wrong call")
passed = sum(on_the_wrong_call(2, seed) == 0 for seed in range(1000))
print(f"a test with 2 requests passes {passed} times in 1,000")
</script>
</py-cell>

<div slot="why">

**1,999 of 2,000.** One line is right by luck. Nothing raised an error: every call has a summary, and it belongs to somebody else. If those are customers, you have also shown one customer's words to another.

The small test passed about half the time, because two results have only two orders. Both vendors warn about this and tell you to use `custom_id`. Put a real key into it, such as the call's id, and not a row number that changes when the query changes.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: half price costs more.** Another job asks 1,000 questions about one long handbook: 20,000 shared tokens, 500 of its own, 100 out. Live, your [prompt cache](#/l/12-production/prompt-and-semantic-caching) hits 95 times in 100. Reading a cached token costs 0.05 of the input price, writing it 1.25. You move the job to a batch.

<predict-q id="b2-p" kind="choice">

In the batch only 30 of 100 requests hit the cache. What happens to the bill?

- It halves
- It stays about the same
- <span data-correct>It almost triples</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · two discounts" uses="batch_desk">
<script type="text/x-python" data-part="starter">
def for_1000(hits, half):
    """Dollars for 1,000 requests on Sonnet 5.6. hits: share of requests that read the cache. None: no caching."""
    factor = 1 if hits is None else hits * 0.05 + (1 - hits) * 1.25
    full = 1000 * (20000 * factor * 2 + 500 * 2 + 100 * 10) / 1e6
    return full / 2 if half else full

print(f"live, 95% hits   ${for_1000(0.95, False):6.2f}")
for hits in (None, 0.30, 0.80, 0.85, 0.98):
    print(f"batch, {'no cache' if hits is None else f'{hits:.0%} hits':9} ${for_1000(hits, True):6.2f}")
</script>
</py-cell>

<div slot="why">

**$6.40 live, $18.80 in the batch.** For a long shared start, a cache hit is a discount of 95%. The batch gives 50%. If it loses the hits, it loses more than it wins. Here the batch is cheaper only from about 82% hits.

The discounts do stack: at 98% hits the batch costs $2.48. But a batch runs many requests at once and in any order, so a hit is a matter of luck. Anthropic calls it "best-effort", with typical rates "ranging from 30 percent to 98 percent". Send a small batch, read the cached tokens in `usage`, and then decide. Because a batch can take longer than 5 minutes, Anthropic suggests the 1-hour cache for shared starts. Its write costs 2 instead of 1.25.

</div>
</break-it>

## In real models

What we expect to last:

- **Half price is for work nobody waits for.** The saving is half of *that* part of the bill.
- **Plan with the limit, not with the usual time.**
- **Ids, never positions.**
- **A plan B that runs live**, started early enough.
- **Measure the cache before and after** the move.

<right-now checked="2026-12-26">

**The three batch APIs.** <claim-tag kind="documented"></claim-tag>

| | Anthropic | OpenAI | Google (Gemini API) |
|---|---|---|---|
| Price | 50% of standard, input and output | 50% discount | 50% of the standard cost |
| Usual time | "most batches completing within 1 hour" | Not stated | "in majority of cases, it is much quicker" than 24 hours |
| The end | Expires after 24 hours | Expires after 24 hours | Target 24 hours, expires after 48 |
| Finished work of an expired batch | Readable | Readable, and billed | "The job will not have any results to retrieve" |
| One batch | 100,000 requests or 256 MB | 50,000 requests, 200 MB, one model per file | Input file of 2 GB, or 20 MB inline |
| Results kept | 29 days after creation | 30 days by default, can be shorter | See its docs |
| Your live rate limits | Not affected | Not affected. A separate limit on queued input tokens | A separate page of limits |

**Prices per million tokens in a batch**, input and output: Claude Sonnet 5.6 $1 and $5, Claude Haiku 5.5 $0.05 and $0.25 (prompts up to 100,000 tokens), GPT-6.2 Sol $1 and $5, GPT-6 Luna $0.05 and $0.25 (short context).

**Between live and batch.** OpenAI also has background requests with a window, in public beta for its newer models: 30% off for 2 hours, 40% off for 8 hours. These windows are targets. Its older Flex tier is being wound down.

**Not possible in an Anthropic batch:** streaming, fast mode, server-side fallbacks, and zero data retention. Requests and responses are stored for up to 29 days.

Sources: [Anthropic: batch processing](https://platform.claude.com/docs/en/build-with-claude/batch-processing) · [OpenAI: Batch API](https://developers.openai.com/api/docs/guides/batch) · [OpenAI: background mode](https://developers.openai.com/api/docs/guides/background) · [Google: Batch API](https://aistudio.google.com/docs/batch-api)

</right-now>

**What to do with this as an engineer**

1. List your jobs by dollars a day. Write beside each who waits, and until when.
2. Move the largest one that can wait. Often it is an eval run or a judge.
3. Send one request live, then ten in a batch, then all.
4. Log for each batch: sent, ended, and the four counts. After a month you know your own usual time.
5. Break it on purpose: pretend the batch never ends, and see whether 08:00 still works.

## Go deeper

### Large batches or small ones

A batch ends with its slowest request. In the busy night 1 request in 100 is slow, so a batch of 2,000 has about 20 of them. Without cancelling, this part of our simulated results was readable at 08:00 (20 nights):

| Requests in one batch | Readable after 10 hours |
|---|---|
| 2,000 | 0% |
| 500 | 8% |
| 100 | 62% |
| 20 | 91% |

Small batches give you partial results without cancelling anything. The price is more ids to track, and more calls to create and poll them, which have their own rate limit. Google's guide gives the same advice: break up a large job "if intermediate results are needed sooner". The effect is only as strong as the vendor's slow tail, which you have to measure. Ours is invented.

### A crash between sending and saving

Your job sends a batch and dies before it stores the batch id. It restarts. Does it send again? If the first batch is running, you pay for both. Google's guide says plainly: "The creation of a batch job is not idempotent." The same request sent twice makes two jobs.

The repair is a small ledger. Write a row **before** you send (when, how many requests), and add the id after. On restart, a row without an id means "I do not know". Then ask the vendor for its list of batches.

<py-cell id="d1-crash" title="Exercise · after the restart" uses="batch_desk">
<script type="text/x-python" data-part="starter">
def after_restart(row, listed):
    """row: our ledger for this chunk, or None. listed: the vendor's batches."""
    if row is None:
        return "send", None                              # we never got as far as sending
    if row["batch"]:
        return "collect", row["batch"]
    ours = [b["id"] for b in listed if ____]             # could this be the one we sent?
    if len(ours) == 1:
        return ____
    return ("ask a person", None) if ours else ("send", None)

listed = [{"id": "b1", "created": 590, "requests": 2000}, {"id": "b2", "created": 601, "requests": 2000}]
print(after_restart(None, listed))
print(after_restart({"at": 600, "requests": 2000, "batch": None}, listed))
print(after_restart({"at": 600, "requests": 2000, "batch": None}, listed[:1]))
</script>
<script type="text/x-python" data-part="solution">
def after_restart(row, listed):
    """row: our ledger for this chunk, or None. listed: the vendor's batches."""
    if row is None:
        return "send", None                              # we never got as far as sending
    if row["batch"]:
        return "collect", row["batch"]
    ours = [b["id"] for b in listed if b["created"] >= row["at"] and b["requests"] == row["requests"]]
    if len(ours) == 1:
        return "collect", ours[0]
    return ("ask a person", None) if ours else ("send", None)

listed = [{"id": "b1", "created": 590, "requests": 2000}, {"id": "b2", "created": 601, "requests": 2000}]
print(after_restart(None, listed))
print(after_restart({"at": 600, "requests": 2000, "batch": None}, listed))
print(after_restart({"at": 600, "requests": 2000, "batch": None}, listed[:1]))
</script>
<script type="text/x-python" data-part="check">
_row = {"at": 600, "requests": 2000, "batch": None}
_b = lambda i, c, n: {"id": i, "created": c, "requests": n}
assert after_restart(_row, [_b("old", 590, 2000)]) == ("send", None), "The batch called old was created at 590, before we wrote the row at 600. It is last night's. Compare created with row['at']."
assert after_restart(_row, [_b("x", 610, 500)]) == ("send", None), "A batch with 500 requests is another job. Compare the number of requests as well."
assert after_restart(_row, [_b("b2", 601, 2000), _b("x", 610, 500)]) == ("collect", "b2"), f"Batch b2 fits in time and size: return ('collect', 'b2'). Yours: {after_restart(_row, [_b('b2', 601, 2000), _b('x', 610, 500)])}."
assert after_restart(_row, [_b("b2", 601, 2000), _b("b3", 602, 2000)])[0] == "ask a person", "Two batches fit. Do not guess."
</script>
<div data-hint>Two facts are known on both sides: when, and how many requests.</div>
<div data-hint><code>b["created"] &gt;= row["at"] and b["requests"] == row["requests"]</code>, then <code>"collect", ours[0]</code>.</div>
</py-cell>

Clocks differ, so in real code allow a minute before `row["at"]`. OpenAI's batches take a `metadata` field: put your job's own key there and compare that instead. Storing the results must be safe to repeat too: write by `custom_id`, so that a second collection overwrites and does not add.

### More than two lanes

With OpenAI's windows you can choose between full price, 30%, 40% and 50% off. A window is a target or an expiry, not a promise. So the question is not "does the window fit?", but "if it fails, is there time to do the work again?"

<py-cell id="d2-lanes" title="Exercise · the cheapest safe lane" uses="batch_desk">
<script type="text/x-python" data-part="starter">
LANES = [("live", 0, 1.00), ("2-hour window", 2, 0.70), ("8-hour window", 8, 0.60), ("batch", 24, 0.50)]

def cheapest_lane(hours_left, redo_hours):
    """redo_hours: how long the whole job takes when it is done live."""
    safe = [(name, hours, price) for name, hours, price in LANES if hours == 0 or ____]
    return ____                                          # the name of the cheapest one

for hours in (1, 3, 8, 10, 24, 48):
    print(f"needed in {hours:2} hours: {cheapest_lane(hours, redo_hours=1)}")
</script>
<script type="text/x-python" data-part="solution">
LANES = [("live", 0, 1.00), ("2-hour window", 2, 0.70), ("8-hour window", 8, 0.60), ("batch", 24, 0.50)]

def cheapest_lane(hours_left, redo_hours):
    """redo_hours: how long the whole job takes when it is done live."""
    safe = [(name, hours, price) for name, hours, price in LANES if hours == 0 or hours + redo_hours <= hours_left]
    return min(safe, key=lambda lane: lane[2])[0]        # the name of the cheapest one

for hours in (1, 3, 8, 10, 24, 48):
    print(f"needed in {hours:2} hours: {cheapest_lane(hours, redo_hours=1)}")
</script>
<script type="text/x-python" data-part="check">
assert cheapest_lane(24, 1) != "batch", "A batch may take all 24 hours, and then there is no hour left to do it live. Add redo_hours to the window."
assert cheapest_lane(48, 1) == "batch", f"With 48 hours the batch is safe and the cheapest. Yours: {cheapest_lane(48, 1)!r}. Take the smallest price, and return the name."
assert cheapest_lane(9, 1) == "8-hour window", "8 hours plus 1 hour fit exactly into 9. Use <=."
assert cheapest_lane(48, 30) == "8-hour window", "If the live run takes 30 hours, a 24-hour window leaves too little. Use the parameter redo_hours."
assert cheapest_lane(0.5, 1) == "live", "With half an hour left only the live lane remains."
</script>
<div data-hint>The window and the live run come one after the other, so add them.</div>
<div data-hint><code>hours + redo_hours &lt;= hours_left</code>, then <code>min(safe, key=lambda lane: lane[2])[0]</code>.</div>
</py-cell>

This rule is stricter than step 4, where a 10-hour job went into a 24-hour batch. That works because a batch can be cancelled early and gives back what is done. Step 4 is the better bargain if you can cancel. This rule is for jobs that you send and forget.

### Batches and agents

One batch request is one model turn. If the model answers with a call to **your** tool, the turn ends, your code runs the tool, and the next turn needs a new request. Ten turns are ten batches, one after the other. With an hour each, that is a working day. The vendors' own server-side tools can run inside a batch.

So batch the single-turn parts around an agent: classify the inbox before it starts, grade its traces after it ends.

### What changes besides the price

- **Limits.** Batches do not use up the [rate limits](#/l/12-production/rate-limits-and-timeouts) of your live traffic at Anthropic and OpenAI. A backfill in a batch cannot starve your users. Plan B can: 1,500 live requests at 07:30 compete with the first customers. Give it a small share of the bucket.
- **Budget.** Anthropic warns that batches "might go slightly over" a spend limit. A [budget check](#/l/12-production/budgets-and-graceful-failure) before sending must count the whole batch.
- **Personal data.** Your requests are stored at the vendor for weeks. Anthropic's batches are not eligible for zero data retention. Ask the person who signed that agreement before you move call transcripts.
- **Safety replies.** Anthropic's server-side fallback does not work in batches. Look at `stop_reason` in every succeeded result. "Succeeded" means that a message exists, not that it is good.

### Trade-offs

- **Simple or on time.** Without a deadline, skip plan B: send, look the next morning, repeat what expired.
- **Fewer or smaller batches.** Small ones give partial results. Large ones are easier to track.
- **Batch or a cheaper model.** Half price on Sonnet 5.6 is still ten times the live input price of Haiku 5.5. If the small model passes your eval, do both.
- **Fresh or cheap.** Tags from the night are up to a day old. If a wrong queue costs an hour at noon, live tagging for $6.60 a day is the better deal.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Answers are fluent and about something else | Joined by position | Compare an id inside the text with its row |
| Every line is `errored` | A mistake in the template, seen only at the end | Send one request live first |
| The job is late once a month | It waits for `ended`, with no last moment | Pretend that the batch never ends |
| The bill rose after the move | Cache hits were lost | Cached tokens in `usage`, before and after |
| Everything was paid twice | Sent again after a crash | Count the batches at the vendor per day |
| 20 rows are missing | The code loops over the results | Loop over the requests |
| Results are gone | Collected after they were deleted | Copy them on the day they are ready |

### Harder exercises

1. Cut the 2,000 calls into 20 batches in `night`. What do the busy and the jammed night cost now?
2. Give plan B only 20 requests a minute. When must it start, and what does the jammed night cost?
3. Send the batch at 18:00 instead of 22:00. What is the saving on jammed nights, and which calls are missing?
4. Add the tags job with its 60,000 requests to the same night. Is there still a plan B?

### Interview questions

**When would you use a batch API?**
When nobody waits: evals, backfills, tagging, grading. I sort jobs by dollars and by how long the answer may take. The saving is half of the part that can move, so if chat is most of the bill, the batch will not save half.

**How do you use it with a deadline?**
I treat the documented limit as the plan and the usual time as luck. I compute the last moment at which the whole job can still run live. If the batch has not ended by then, I cancel it, keep what is done, and run the rest at full price.

**The batch says it ended. What can still be wrong?**
Single requests can be errored, expired or canceled. The order is not mine, so I join by `custom_id`. I loop over what I asked, so that missing lines show up. Bad requests go to a fix list and others are repeated. And a succeeded request can still hold a refusal or a cut-off answer.

**The team moved a job to a batch and the bill went up. Why?**
I look at cached tokens first. With a long shared prompt a warm cache is worth more than half price, and a batch may hit it less often. Then I look for work that was sent twice.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="deadline minus the time to run the whole job live, minus a margin">

When is the last moment to cancel a batch that has a deadline?

<div slot="answer">

The deadline, minus the time the **whole** job needs live, minus a margin. 2,000 calls at 100 a minute with 10 minutes of margin: 07:30 for 08:00.

</div>
</recall-q>
<recall-q id="r2">

A batch has finished 1,947 of its 2,000 requests after an hour. How many can you read, and how do you match them later?

<div slot="answer">

None, until the whole batch has ended, expired or been cancelled. Then match by `custom_id`, because the order is the finishing order. By position 1,999 of 2,000 were wrong.

</div>
</recall-q>
<recall-q id="r3">

How can a half-price batch cost more than live requests?

<div slot="answer">

It can lose the cache hits. With 20,000 shared tokens, live at 95% hits cost $6.40 for 1,000 requests, and the batch at 30% hits cost $18.80.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-batch-processing,openai-batch-api,gemini-batch-api,anthropic-pricing"></res-list>
