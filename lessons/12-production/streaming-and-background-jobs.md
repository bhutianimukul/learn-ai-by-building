---
id: 12-production/streaming-and-background-jobs
title: Ship 2: streaming and background jobs
build: A streaming endpoint that stops paying when the reader leaves, and a job queue whose work survives a dead worker.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["streaming-events", "api-request"]
widget: streaming-and-background-jobs
sources:
  - FastAPI, Server-Sent Events (SSE) | https://fastapi.tiangolo.com/tutorial/server-sent-events/ | opened 2026-12-26
  - FastAPI, Background Tasks | https://fastapi.tiangolo.com/tutorial/background-tasks/ | opened 2026-12-26
  - WHATWG, HTML Living Standard, Server-sent events | https://html.spec.whatwg.org/multipage/server-sent-events.html | last updated 2026-12-21
  - Amazon SQS, Visibility timeout | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html | opened 2026-12-26
  - Celery, Tasks | https://docs.celeryq.dev/en/stable/userguide/tasks.html | opened 2026-12-26
  - OpenAI, Background mode | https://developers.openai.com/api/docs/guides/background | opened 2026-12-26
  - Anthropic, Python SDK | https://platform.claude.com/docs/en/api/sdks/python | opened 2026-12-26
  - PostgreSQL, SELECT | https://www.postgresql.org/docs/current/sql-select.html | opened 2026-12-26
  - SQLite, RETURNING | https://www.sqlite.org/lang_returning.html | opened 2026-12-26
---

A chat answer takes 8 seconds. A report over forty documents takes 8 minutes. A plain request and response suits neither.

For the chat answer, you send the words while they are written. For the report, you say "accepted, here is a number", close the connection, and let another process do the work. You will build both. In each, the hard part is the same: somebody goes away in the middle. The reader closes the tab, or the worker dies.

### What runs on this page

- **The queue is real**: a SQLite table and real SQL, in your browser.
- **The model is a stand-in.** It writes eleven fixed pieces of text, or up to 200 for a test, and counts them. The counter plays the bill.
- **The clock is a number**, so nobody waits.
- **The FastAPI version** is under Go deeper. We wrote it from the docs and **have not run it**.

How to *read* a stream, cut anywhere by the network, is a lesson of its own: [Streaming](#/l/8-building/streaming). Here you are the one who sends it.

## Predict

A worker takes a job that needs 45 seconds. When a worker takes a job, the queue reserves it for 30 seconds. After that the queue believes the worker is dead and gives the job to someone else. Nobody dies today. A result is accepted only from the worker who holds the job now. After three tries the queue gives up.

<predict-q id="p-lease" kind="choice">

What happens to this job?

- It is done once, 15 seconds late
- It is done twice, and the second result is thrown away
- <span data-correct>It is paid for three times and never done</span>

<div slot="reveal">

**Three times paid, no result.** At second 30 the job goes to a second worker. At 45 the first one finishes, and is told: too late, this is no longer yours. At 60 the job is taken from the second one too. Everyone works, nobody fails, and there is no report.

You will watch this in the box below, and fix it with a heartbeat.

</div>
</predict-q>

## Play

Two workers, A and B, and one job. A row shows when each worked on it.

1. The box opens with the case from above. Count the starts. Then switch the **heartbeat** on.
2. Choose a job of 20 seconds and let **A die at second 15**. When does B notice?
3. Now let the job **leave the queue when it is claimed**. Read the last line.

<job-lab id="lab"></job-lab>

The player tells your case event by event.

<flow-player flow="two-workers" input-from="#lab" title="One job, two workers"></flow-player>

## The idea

Start with one question: **is a person watching?**

| | Who waits | You send | If the connection breaks |
|---|---|---|---|
| **Answer** | A person, a second or two | The whole reply | Ask again |
| **Stream** | A person, reading | Pieces, then "done" | The work should stop |
| **Job** | Nobody | A job number at once, the result later | The work must go on |

The last column is the important one. In a stream, a reader who leaves makes the rest worthless. In a job, the browser tab has nothing to do with the work.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="Stream: the reader leaves, stop the model. Job: the reader leaves, keep working.">
  <text x="12" y="34" font-size="21">stream: reader leaves</text>
  <path class="ink" d="M222 28 L252 28 M243 21 L254 28 L243 35"/>
  <text x="266" y="34" font-size="21">stop the model</text>
  <path class="ink hl" d="M264 42 Q330 47 400 41"/>
  <text x="12" y="92" font-size="21">job: reader leaves</text>
  <path class="ink" d="M222 86 L252 86 M243 79 L254 86 L243 93"/>
  <text x="266" y="92" font-size="21">keep working</text>
  <text x="12" y="134" font-size="16" class="soft">decide which one you are building before you write it</text>
</svg>
</figure>

<catch-up id="streaming-events">

In this lesson: your server reads such a stream from the vendor and sends its own to the browser. Your users see your events, not the vendor's.

</catch-up>

A [[job queue|job-queue]] is a list of work that outlives the process that wrote it. A [[worker]] is a process that takes a job, does it, and takes the next. The difficult moment is a worker that dies: it cannot tell anyone.

So a worker does not own a job. It **borrows** it, for a limited time. That is a [[lease]]. When the time runs out, the job is free again. A worker that needs longer extends its lease while it works: a [[heartbeat]].

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Claim: borrow the job for 30 seconds. Heartbeat: still here, 30 more. Silence: someone else takes it. Finish: only if it is still mine.">
  <text x="14" y="34" font-size="20">claim: mine for 30 s</text>
  <text x="14" y="74" font-size="20">heartbeat: 30 more</text>
  <path class="ink hl" d="M12 82 Q90 88 172 81"/>
  <text x="14" y="122" font-size="20">silence: anyone's</text>
  <text x="14" y="162" font-size="20">finish: only if still mine</text>
  <text x="14" y="206" font-size="15" class="soft">slow and dead look the same</text>
  <text x="14" y="226" font-size="15" class="soft">from outside</text>
</svg>
</figure>

<predict-q id="i-dead" kind="number" answer="30">

The lease is 30 seconds. A worker claims a job at second 0 and is killed at second 15. No heartbeat was sent. At which second can another worker take the job?

<div slot="reveal">

**30.** The queue does not see the death. It sees only that the time is up.

</div>
</predict-q>

It works like a library book with a return date. If you do not bring it back or extend it, the next reader gets it. The comparison stops here: two workers can really hold the same job for a while, and both cost money.

## Code along

Four steps: two for the stream, two for the queue.

### Step 1: send your own events

Turn each piece from the model into one server-sent event. An event ends with a blank line. That is a trap: a model's text contains blank lines too. JSON solves it, because it writes a line break as the two characters `\n`.

The status 200 went out before the first word. So an error in the middle cannot be a status. It has to be an event, and so does "that was all".

<py-cell id="s1-frames" title="Step 1 · pieces in, events out" uses="job_desk">
<script type="text/x-python" data-part="starter">
import asyncio, json

def frame(event, data):
    return f"event: {event}\ndata: {____}\n\n"    # data as JSON, on one line

async def relay(upstream):
    try:
        async for piece in upstream:
            yield frame("delta", {"text": piece})
        yield ____                                # an event "done", with {} as its data
    except Broken:
        yield frame(____, {"message": "The answer stopped early. Try again."})

for name, upstream in (("good", Upstream()), ("breaks", Upstream(breaks_after=4))):
    sent = asyncio.run(deliver(relay(upstream)))
    print(name)
    for event, data in read_events(sent)[-6:]:
        print("  ", event, data)
</script>
<script type="text/x-python" data-part="solution">
import asyncio, json

def frame(event, data):
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"    # data as JSON, on one line

async def relay(upstream):
    try:
        async for piece in upstream:
            yield frame("delta", {"text": piece})
        yield frame("done", {})                   # an event "done", with {} as its data
    except Broken:
        yield frame("failed", {"message": "The answer stopped early. Try again."})

for name, upstream in (("good", Upstream()), ("breaks", Upstream(breaks_after=4))):
    sent = asyncio.run(deliver(relay(upstream)))
    print(name)
    for event, data in read_events(sent)[-6:]:
        print("  ", event, data)
</script>
<script type="text/x-python" data-part="check">
_ev = read_events(asyncio.run(deliver(relay(Upstream()))))
try:
    _text = "".join(json.loads(d)["text"] for e, d in _ev if e == "delta")
except (ValueError, TypeError, KeyError):
    raise AssertionError(f"The browser cannot read this data as JSON: {_ev[0][1]!r}. Use json.dumps(data). Python's own text for a dictionary has single quotes, and plain text breaks at a blank line.")
assert _text == "".join(TEXT), f"The text did not arrive whole: {_text!r}."
assert _ev[-1] == ("done", "{}"), f"The last event should be done, with {{}}. It is {_ev[-1]}. Without it, a reader cannot tell a finished answer from a broken one."
_bad = read_events(asyncio.run(deliver(relay(Upstream(breaks_after=4)))))
assert _bad[-1][0] not in ("done", "delta", "message"), f"After an error the last event is {_bad[-1][0]!r}. Give the failure its own name, such as failed."
assert _bad[-1][0] != "error", "Browsers already use the name error for a lost connection. Call yours failed, so that the page can tell them apart."
</script>
<div data-hint><code>json.dumps(data)</code> gives JSON on one line.</div>
<div data-hint><code>yield frame("done", {})</code>, and for the failure the name <code>"failed"</code>.</div>
</py-cell>

A page that receives neither `done` nor `failed` knows that the connection broke. Three endings, and all three can be told apart.

### Step 2: when the reader leaves, stop paying

A reader closes the tab after three pieces. The web server notices and closes your generator. Your connection to the vendor is a different one. As long as it is open, the model may keep writing. Close it in a `finally`, which runs on every way out.

<py-cell id="s2-leave" title="Step 2 · the tab is closed" uses="job_desk">
<script type="text/x-python" data-part="starter">
import asyncio

async def leaky(upstream):
    async for piece in upstream:
        yield frame("delta", {"text": piece})
    yield frame("done", {})

async def relay(upstream):
    try:
        async for piece in upstream:
            yield frame("delta", {"text": piece})
        yield frame("done", {})
    except Broken:
        yield frame("failed", {"message": "The answer stopped early. Try again."})
    ____:                                         # on every way out
        ____                                      # upstream.close() is async

for handler in (leaky, relay):
    upstream = Upstream(["word "] * 200)
    asyncio.run(deliver(handler(upstream), leaves_after=3))
    print(f"{handler.__name__}: the reader got 3 pieces, the model wrote {upstream.written}")
</script>
<script type="text/x-python" data-part="solution">
import asyncio

async def leaky(upstream):
    async for piece in upstream:
        yield frame("delta", {"text": piece})
    yield frame("done", {})

async def relay(upstream):
    try:
        async for piece in upstream:
            yield frame("delta", {"text": piece})
        yield frame("done", {})
    except Broken:
        yield frame("failed", {"message": "The answer stopped early. Try again."})
    finally:                                      # on every way out
        await upstream.close()                    # upstream.close() is async

for handler in (leaky, relay):
    upstream = Upstream(["word "] * 200)
    asyncio.run(deliver(handler(upstream), leaves_after=3))
    print(f"{handler.__name__}: the reader got 3 pieces, the model wrote {upstream.written}")
</script>
<script type="text/x-python" data-part="check">
_u = Upstream(["word "] * 200)
asyncio.run(deliver(relay(_u), leaves_after=3))
assert _u.closed, "The reader left and the vendor's stream is still open. Use `finally:` and `await upstream.close()`. `else:` runs only when all went well, and without `await` nothing happens."
assert _u.written < 10, f"The model wrote {_u.written} pieces for a reader who saw 3."
for _x in (Upstream(), Upstream(breaks_after=2)):
    asyncio.run(deliver(relay(_x)))
    assert _x.closed, "Close the stream at a normal end and after an error too."
</script>
<div data-hint>The word is <code>finally</code>.</div>
<div data-hint><code>await upstream.close()</code>. Without <code>await</code>, Python makes the call object and never runs it.</div>
</py-cell>

**3 against more than 100**, and the leaky one was still writing when we stopped counting. Closing stops further writing. It is not a promise of a refund: [the streaming lesson](#/l/8-building/streaming~cancelling-what-stops-and-what-is-still-billed) has the vendor's words.

### Step 3: accept a job, once

Now the report. The endpoint writes one row, in state `queued`, and answers **202 Accepted** with the job's number. The client asks later: `GET /v1/reports/1`.

People press buttons twice, and phones send again when the network drops. So the client sends an [[idempotency key|idempotency-key]] with the request, one per intended report. The column `key` is unique. The same key must give the same job.

<py-cell id="s3-submit" title="Step 3 · one row per intention" uses="job_desk">
<script type="text/x-python" data-part="starter">
def submit(db, key, work, owner="ana"):
    """Returns (status, job id)."""
    db.execute("""INSERT INTO jobs (key, work, owner) VALUES (?, ?, ?)
                  ON CONFLICT (key) DO ____""", (key, work, owner))      # the key exists: change what?
    row = db.execute("SELECT id FROM jobs WHERE ____ = ?", (key,)).fetchone()
    return ____, row[0]                           # "accepted", not "done"

db = new_queue()
print(submit(db, "click-1", "report on 40 documents"))
print(submit(db, "click-1", "report on 40 documents"))      # the same click, sent again
print(submit(db, "click-2", "report on 12 documents"))
print("rows:", db.execute("SELECT COUNT(*) FROM jobs").fetchone()[0])
</script>
<script type="text/x-python" data-part="solution">
def submit(db, key, work, owner="ana"):
    """Returns (status, job id)."""
    db.execute("""INSERT INTO jobs (key, work, owner) VALUES (?, ?, ?)
                  ON CONFLICT (key) DO NOTHING""", (key, work, owner))      # the key exists: change what?
    row = db.execute("SELECT id FROM jobs WHERE key = ?", (key,)).fetchone()
    return 202, row[0]                            # "accepted", not "done"

db = new_queue()
print(submit(db, "click-1", "report on 40 documents"))
print(submit(db, "click-1", "report on 40 documents"))      # the same click, sent again
print(submit(db, "click-2", "report on 12 documents"))
print("rows:", db.execute("SELECT COUNT(*) FROM jobs").fetchone()[0])
</script>
<script type="text/x-python" data-part="check">
_db = new_queue()
_a, _b, _c = submit(_db, "k1", "same words"), submit(_db, "k1", "same words"), submit(_db, "k2", "same words")
assert _a[0] == 202, f"The work has not been done yet, so the status is 202 Accepted. You returned {_a[0]}."
assert _a[1] == _b[1], f"The same key gave two jobs, {_a[1]} and {_b[1]}. The report would be written and paid for twice."
assert _c[1] != _a[1], "Two different keys with the same text are two intentions, so two jobs. Look the row up by key, not by work."
</script>
<div data-hint><code>sqlite3.OperationalError: near "____"</code> means that a gap inside the SQL is still open. When the key exists, do nothing.</div>
<div data-hint><code>DO NOTHING</code>, then <code>WHERE key = ?</code>, then <code>202</code>.</div>
</py-cell>

### Step 4: borrow, work, give back

`claim` takes one job in a single statement, so two workers can never take the same row at the same moment. `finish` saves the result, but only for the worker who holds the job now.

<py-cell id="s4-claim" title="Step 4 · a lease" uses="job_desk">
<script type="text/x-python" data-part="starter">
def claim(db, worker, now, lease=30):
    """Take the oldest free job. Returns (id, work) or None."""
    return db.execute("""
        UPDATE jobs SET state = 'running', worker = ?, lease_until = ?, tries = tries + 1
        WHERE id = (SELECT id FROM jobs
                    WHERE state = 'queued' OR (state = 'running' AND lease_until ____ ?)
                    ORDER BY id LIMIT 1)
        RETURNING id, work""", (worker, ____, now)).fetchone()        # until when is it ours?

def finish(db, job, worker, result):
    """True when the result was saved."""
    return db.execute("""UPDATE jobs SET state = 'done', result = ?
                         WHERE id = ? AND state = 'running' AND ____ = ?""",
                      (result, job, worker)).rowcount == 1

story = simulate(20, dies_at=15, claim=claim, finish=finish)
for second, worker, what in story["log"]:
    print(f"{second:3} s  {worker} {what}")
print("state:", story["state"], "| paid for", story["paid"])
</script>
<script type="text/x-python" data-part="solution">
def claim(db, worker, now, lease=30):
    """Take the oldest free job. Returns (id, work) or None."""
    return db.execute("""
        UPDATE jobs SET state = 'running', worker = ?, lease_until = ?, tries = tries + 1
        WHERE id = (SELECT id FROM jobs
                    WHERE state = 'queued' OR (state = 'running' AND lease_until <= ?)
                    ORDER BY id LIMIT 1)
        RETURNING id, work""", (worker, now + lease, now)).fetchone()        # until when is it ours?

def finish(db, job, worker, result):
    """True when the result was saved."""
    return db.execute("""UPDATE jobs SET state = 'done', result = ?
                         WHERE id = ? AND state = 'running' AND worker = ?""",
                      (result, job, worker)).rowcount == 1

story = simulate(20, dies_at=15, claim=claim, finish=finish)
for second, worker, what in story["log"]:
    print(f"{second:3} s  {worker} {what}")
print("state:", story["state"], "| paid for", story["paid"])
</script>
<script type="text/x-python" data-part="check">
_db = new_queue()
submit(_db, "k", "w")
assert claim(_db, "A", 0) == (1, "w"), "A waiting job should be claimed: (1, 'w')."
assert claim(_db, "B", 29) is None, "At second 29 worker B took a job that A holds until second 30. Is lease_until now + lease, and is the comparison the right way round?"
assert claim(_db, "B", 30) == (1, "w"), "At second 30 A's lease is over, so B should get the job: lease_until <= now."
assert finish(_db, 1, "A", "late") is False, "A's lease ran out and B has the job now, and A's result was still accepted. Check the column worker."
assert finish(_db, 1, "B", "fresh") is True, "B holds the job, so B's result is saved."
submit(_db, "k2", "w2")
claim(_db, "A", 100)
assert claim(_db, "B", 101) is None, "A claimed at second 100 and B took the same job at 101. The lease ends at now + lease, which is 130, not at 30."
</script>
<div data-hint>The lease ends at <code>now + lease</code>. It is over when that moment is now or in the past: <code>&lt;=</code>.</div>
<div data-hint>The last gap is the column that says who holds the job: <code>worker</code>.</div>
</py-cell>

A dies at 15, B starts the job from the beginning at 30, and the report is there at 50. It was paid for twice, once in part. That is the price of not losing it.

## Break it

<break-it id="b1">

**Experiment 1: tidy up early.** Taking a job off the list as soon as somebody has it looks tidy, and no job is ever done twice. The job needs 20 seconds, and A dies at second 15.

<predict-q id="b1-p" kind="choice">

What does the queue say afterwards?

- The job is still running
- The job has failed
- <span data-correct>Nothing is wrong, and there is no report</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · done when claimed" uses="job_desk">
<script type="text/x-python" data-part="starter">
for name, early in (("leaves the queue when finished", False), ("leaves the queue when claimed ", True)):
    story = simulate(20, dies_at=15, early=early)
    print(f"{name}: {story['state']}, paid for {story['paid']}")
</script>
</py-cell>

<div slot="why">

**Lost, and nobody is told.** `lost` is our script's word. The queue's own row says `done`, which looks like success. The user waits for a number that will never change.

You choose between two promises. **At most once**: tidy up first, a crash can lose work. **At least once**: tidy up last, a crash can repeat work. Nobody can offer "exactly once" for a call to somebody else's server, because the worker can die between the call and the note about it.

For most work with models, choose at least once, and make a repeat harmless. The [checkpoint lesson](#/l/10-agents/checkpoints-and-resuming) builds that for actions such as refunds. Check what your tool does: Celery, a widely used queue for Python, tidies up early by default.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: slow is not dead.** The case from Predict: the job needs 45 seconds, the lease is 30, nobody dies. Then the same with a heartbeat every 10 seconds.

<predict-q id="b2-p" kind="number" answer="1">

How many times is the job paid for **with** the heartbeat?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the lease is too short" uses="job_desk">
<script type="text/x-python" data-part="starter">
for name, beat in (("no heartbeat", None), ("every 10 s", 10)):
    story = simulate(45, lease=30, beat=beat)
    print(f"{name}: {story['state']}, paid for {story['paid']}")
    for second, worker, what in story["log"]:
        print(f"   {second:3} s  {worker} {what}")
</script>
</py-cell>

<div slot="why">

**Once, and done at second 45.** Without it: three starts, at 0, 30 and 60, three results refused as too late, and "given up" at 90. Everything was busy and no error was raised.

This appears on the day the jobs grow: longer documents, a slower model, a vendor with a bad afternoon. The slower the model, the more often you pay for it.

<figure class="hand-note">
<svg viewBox="0 0 430 120" role="img" aria-label="Without a heartbeat, a longer lease only moves the problem. With a heartbeat, the lease says how fast you notice a death, not how long a job may take.">
  <text x="12" y="34" font-size="20">lease = longest job I can imagine</text>
  <path class="ink no" d="M8 29 L300 22"/>
  <text x="12" y="80" font-size="20">lease = how fast I notice a death</text>
  <path class="ink hl" d="M10 88 Q150 95 306 87"/>
  <text x="12" y="110" font-size="16" class="soft">plus a heartbeat</text>
</svg>
</figure>

A longer lease of 60 seconds also saves this job. But then a dead worker is noticed only after 60 seconds, and a job of 90 fails again. With a heartbeat, the lease no longer depends on the length of the job.

</div>
</break-it>

## In real models

What we expect to last:

- **Decide who owns the work.** The connection owns a stream. The queue owns a job.
- **Every ending has a name.** Done, failed, and silence. Code and people read silence as success unless you say otherwise.
- **Slow and dead look the same from outside.** Only a heartbeat tells them apart.

<right-now checked="2026-12-26">

**What the tools do for you.** <claim-tag kind="documented"></claim-tag>

| | |
|---|---|
| FastAPI, since 0.135.0 | `EventSourceResponse` turns what you `yield` into events. It sends a comment every 15 seconds of silence, and headers against caching and against buffering in nginx |
| Amazon SQS | The lease is called *visibility timeout*. Default 30 seconds, at most 12 hours. Its docs advise a heartbeat, and a separate queue for jobs that keep failing |
| Celery | "The default behavior is to acknowledge the message in advance, just before it's executed". `acks_late` changes that, "if your task is idempotent". Even then a task whose process is killed is not run again, unless you also set `task_reject_on_worker_lost` |
| OpenAI, background mode | The vendor runs the job: `background: true`, then ask for the status. A stream that drops can be resumed "by passing the last event's `sequence_number` as `starting_after`" |
| Anthropic's Python SDK | Refuses, with a `ValueError`, an ordinary request that it expects to take longer than about 10 minutes, unless you set your own `timeout`. Stream it instead, even in a worker |

Sources: [FastAPI](https://fastapi.tiangolo.com/tutorial/server-sent-events/) · [SQS](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html) · [Celery](https://docs.celeryq.dev/en/stable/userguide/tasks.html) · [OpenAI](https://developers.openai.com/api/docs/guides/background) · [Anthropic](https://platform.claude.com/docs/en/api/sdks/python)

</right-now>

**What to do with this as an engineer**

1. Close the tab during a streamed answer. Watch your own log: does the call to the vendor end?
2. Kill a worker in the middle of a job. Time how long until the job runs again.
3. Put an alert on the **age of the oldest waiting job**, and on the number of failed jobs. An empty queue proves nothing.
4. Ask of each kind of job: what if this runs twice?

## Go deeper

### Which way for which work

These limits are our rules of thumb.

| Work | Way |
|---|---|
| Under 2 seconds, or a machine is asking | Plain answer |
| A person reads along, up to about a minute | Stream |
| Longer than a minute, or it must finish even if the person leaves | Job |
| Thousands of requests, due tomorrow | [The vendor's batch service](#/l/12-production/batching-for-cost), at half the price |

A job can also be watched. It writes its progress into a table, ending with a `done` event, and a stream reads that table. Then the stream can break as often as it likes, and the work does not notice. You build that below.

### The same in FastAPI

Written from the docs, **not run**.

```python
@app.post("/v1/answer/stream", response_class=EventSourceResponse)
async def stream(body: Question) -> AsyncIterable[ServerSentEvent]:
    try:
        async with client.messages.stream(model=MODEL_ID, max_tokens=1024,
                messages=[{"role": "user", "content": body.question}]) as upstream:
            async for text in upstream.text_stream:
                yield ServerSentEvent(event="delta", data={"text": text})
            final = await upstream.get_final_message()
        yield ServerSentEvent(event="done", data={"stop_reason": final.stop_reason})
    except APIError:
        yield ServerSentEvent(event="failed", data={"message": "The answer stopped early. Try again."})

@app.post("/v1/reports", status_code=202)
async def create_report(body: Report, idempotency_key: Annotated[str, Header()], user: SignedIn):
    _, job = submit(db, f"{user.id}:{idempotency_key}", body.model_dump_json(), user.id)
    return {"id": job}
```

`async with` is the `finally` of step 2: it closes the vendor's stream on every way out. `data` is written as JSON by FastAPI. The stop reason goes along, because an answer cut at `max_tokens` also ends normally. `SignedIn` stands for your own login check.

The key is stored together with the user, so that two users with the same key do not get each other's job. For the same reason `GET /v1/reports/7` must check whose job number 7 is. **A job number is not a permission.**

### `BackgroundTasks` is not a queue

FastAPI has a class with a tempting name. It runs a function after the response was sent, in the same process. FastAPI's docs suggest it for "small background tasks (like sending an email notification)", and a tool with a queue for heavy work.

The process is the problem. A [release stops it](#/l/12-production/a-containerised-api): the job gets the grace period and is then gone, with no row that says it existed. That is experiment 1 with a different name. Use it for what you can afford to lose.

### A stream you can come back to

A phone goes through a tunnel. A browser's `EventSource` reconnects by itself and sends the last `id` it saw, in the header `Last-Event-ID`. If your events have numbers and are stored, you send the rest.

<py-cell id="d1-resume" title="Exercise · only what is new" uses="job_desk">
<script type="text/x-python" data-part="starter">
def events_after(db, job, last_id=None):
    """The events after `last_id`. It is the text of the header, or None on a first visit."""
    rows = db.execute("""SELECT n, name, data FROM events
                         WHERE job = ? AND n > ? ORDER BY n""", (job, ____))
    return [f"____: {n}\nevent: {name}\ndata: {data}\n\n" for n, name, data in rows]

db = new_queue()
for done in (10, 20, 30):
    add_event(db, 1, "progress", {"documents": done})
print(len(events_after(db, 1)), "events on the first visit")
add_event(db, 1, "done", {})
print("after a break:", events_after(db, 1, "2"))
</script>
<script type="text/x-python" data-part="solution">
def events_after(db, job, last_id=None):
    """The events after `last_id`. It is the text of the header, or None on a first visit."""
    rows = db.execute("""SELECT n, name, data FROM events
                         WHERE job = ? AND n > ? ORDER BY n""", (job, int(last_id or 0)))
    return [f"id: {n}\nevent: {name}\ndata: {data}\n\n" for n, name, data in rows]

db = new_queue()
for done in (10, 20, 30):
    add_event(db, 1, "progress", {"documents": done})
print(len(events_after(db, 1)), "events on the first visit")
add_event(db, 1, "done", {})
print("after a break:", events_after(db, 1, "2"))
</script>
<script type="text/x-python" data-part="check">
_db = new_queue()
for _i in range(12):
    add_event(_db, 1, "progress", {"n": _i})
add_event(_db, 2, "progress", {"n": 99})
assert len(events_after(_db, 1)) == 12, f"On a first visit there is no header, so all 12 events are new. You sent {len(events_after(_db, 1))}. None has to become 0."
_got = events_after(_db, 1, "9")
assert len(_got) == 3, f"The reader has seen number 9, so 10, 11 and 12 are new: 3 events. You sent {len(_got)}."
assert _got[0].startswith("id: 10\n"), f"Each event must carry its number in the field id, or the browser cannot say where it stopped. Yours starts with {_got[0][:12]!r}."
</script>
<div data-hint>No header means 0. A header is text that anybody can send, so make it a number: <code>int(last_id or 0)</code>.</div>
<div data-hint>The field is called <code>id</code>.</div>
</py-cell>

`EventSource` sends only `GET` requests. A chat that sends its question with `POST` reads the stream with `fetch`, and then your own code has to reconnect.

Should a chat answer survive a closed tab? Then it is a job too, with a stream on top. You pay for answers nobody reads, and nobody loses a long answer in a tunnel. Many products want that for long answers and not for short ones.

### One user, a hundred jobs

Ana sends 100 reports. Ten seconds later Ben sends one. Two workers, 60 seconds per report. "Oldest first" is fair to jobs and unfair to people.

<py-cell id="d2-fair" title="Exercise · Ben should not wait for Ana" uses="job_desk">
<script type="text/x-python" data-part="starter">
def claim_fair(db, worker, now, lease=30):
    """The owner with the fewest running jobs goes first. Then the oldest job."""
    return db.execute("""
        UPDATE jobs SET state = 'running', worker = ?, lease_until = ?, tries = tries + 1
        WHERE id = (SELECT id FROM jobs AS j
                    WHERE state = 'queued' OR (state = 'running' AND lease_until <= ?)
                    ORDER BY (SELECT COUNT(*) FROM jobs AS r
                              WHERE ____ AND r.state = 'running' AND r.lease_until > ?),
                             ____ LIMIT 1)
        RETURNING id, work""", (worker, now + lease, now, now)).fetchone()

print("oldest first: Ben waits", ben_waits(claim), "s")
print("fair:         Ben waits", ben_waits(claim_fair), "s")
</script>
<script type="text/x-python" data-part="solution">
def claim_fair(db, worker, now, lease=30):
    """The owner with the fewest running jobs goes first. Then the oldest job."""
    return db.execute("""
        UPDATE jobs SET state = 'running', worker = ?, lease_until = ?, tries = tries + 1
        WHERE id = (SELECT id FROM jobs AS j
                    WHERE state = 'queued' OR (state = 'running' AND lease_until <= ?)
                    ORDER BY (SELECT COUNT(*) FROM jobs AS r
                              WHERE r.owner = j.owner AND r.state = 'running' AND r.lease_until > ?),
                             id LIMIT 1)
        RETURNING id, work""", (worker, now + lease, now, now)).fetchone()

print("oldest first: Ben waits", ben_waits(claim), "s")
print("fair:         Ben waits", ben_waits(claim_fair), "s")
</script>
<script type="text/x-python" data-part="check">
_db = new_queue()
for _k, _o in (("a1", "ana"), ("a2", "ana"), ("a3", "ana"), ("b1", "ben"), ("b2", "ben")):
    submit(_db, _k, _k, _o)
_order = [claim_fair(_db, f"w{i}", 0)[1] for i in range(5)]
assert _order == ["a1", "b1", "a2", "b2", "a3"], f"With jobs a1 a2 a3 b1 b2 the owners should take turns: a1 b1 a2 b2 a3. Yours started {_order}. Count the running jobs of the same owner, r.owner = j.owner, and use the lowest id when it is a draw."
assert ben_waits(claim_fair) == 50, f"Ben should get the next free worker, after 50 seconds. He waits {ben_waits(claim_fair)}."
</script>
<div data-hint>The inner query counts jobs <code>r</code> that belong to the owner of <code>j</code>: <code>r.owner = j.owner</code>.</div>
<div data-hint>When two owners have the same count, the oldest job goes first: <code>id</code>.</div>
</py-cell>

**2,990 seconds against 50.** Almost 50 minutes for one report, and Ana's last report comes one minute later than before.

### How many workers

[Little's law](#/l/12-production/estimating-cost-and-latency~how-many-are-in-progress-at-once) again: busy workers = jobs per second × seconds per job. 120 reports an hour at 90 seconds each: 120 ÷ 3,600 × 90 = **3** busy on average. With exactly 3, nothing drains the line after a busy moment. Start with one or two more, and let the age of the oldest job tell you. The vendor's [rate limit](#/l/12-production/rate-limits-and-timeouts) counts all workers together, so more of them does not always mean faster. A worker that waits for a model hardly uses its processor, so one process can run several jobs at once.

### Your database, or a queue service?

A table is a good queue for a long time. It has one advantage that a separate service lacks: the job is written **in the same transaction** as the data it belongs to. Either both exist or neither.

SQLite allows one writer at a time, so our single `UPDATE` is safe. In PostgreSQL with many workers, add `FOR UPDATE SKIP LOCKED` to the inner `SELECT`. Its docs say that this option can "avoid lock contention with multiple consumers accessing a queue-like table". Move to a service when you have thousands of jobs a second, or when several teams share the queue.

### Failing, again and again

`tries` is there for the poison job: a document that crashes every worker that opens it. Without a limit it goes round for ever. In our simulation with the lease of 30, a job of 45 seconds and no limit, 20 starts were paid for in 10 minutes. After three tries the state becomes `failed`, and a person looks. Some systems move such jobs to a [[dead-letter queue|dead-letter-queue]].

Do not spend a try on every error. A 429 from the vendor means "later": put the job back with a time before which nobody may take it. A document that is too long will be too long next time as well: fail at once.

For a job of many steps, save after each one. Then a second try starts at document 31 and not at 1. [Checkpoints](#/l/10-agents/checkpoints-and-resuming) shows how.

### Stopping a worker

A release sends SIGTERM to workers too. Stop claiming. Finish the job if it fits in the grace period. If not, give it back: state `queued`, no lease. Then the next worker takes it at once and does not wait for the lease to run out.

### Common bugs

| Symptom | Cause | Fix |
|---|---|---|
| Bills for answers nobody read | The vendor's stream stays open after the tab is closed | `finally`, or `async with` |
| Answers are cut at a blank line | Raw text in `data:` | JSON |
| The page shows half an answer as if it were whole | No `done` event, or nobody checks for it | Three endings, all handled |
| The stream arrives in one piece | Something on the way [buffers](#/l/8-building/streaming~proxies-that-buffer) | Turn buffering off for this path |
| Jobs vanish at each release | `BackgroundTasks`, or tidied up early | A row in a table, tidied up last |
| Long jobs are paid for several times and never finish | Lease shorter than the job, no heartbeat | Heartbeat |
| Two reports for one click | No idempotency key | A unique key per intention |

### Harder exercises

1. Make the heartbeat useful to the worker: when `renew` returns `False`, the job belongs to someone else. Stop at once and save the rest of the money.
2. Add a column `not_before` for jobs that hit a 429, and respect it in `claim`.
3. Let a user cancel a running job. Who has to notice, and when?

### Interview questions

**A user closes the browser during a streamed answer. What should happen?** The server notices, the generator is closed, and its `finally` closes the connection to the vendor. Otherwise the model may keep writing at your cost. If the answer must survive, it was a job and not a stream.

**How do you report an error after the stream has started?** As an event, since the status 200 is already sent. The page must handle three endings: done, failed, and a connection that stops with neither.

**Why a lease and not a lock?** A lock held by a dead worker stays for ever. A lease runs out. The price is that a slow worker can lose its job, so it renews, and `finish` checks who holds it.

**At most once or at least once?** At least once, with repeats made harmless, because a lost job is invisible and a repeated one is only a cost. At most once is right when a repeat hurts more than a loss, and the action cannot be made idempotent.

**Which two numbers do you watch on a queue?** The age of the oldest waiting job, which is what users feel, and the number of jobs that failed for good. The length alone says little without the speed.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A stream stopped. Neither `done` nor `failed` came. What do you know?

<div slot="answer">

The connection broke. The text on screen is a draft of unknown length. Say so, and offer to try again.

</div>
</recall-q>
<recall-q id="r2">

A job takes longer than its lease and there is no heartbeat. What happens?

<div slot="answer">

Another worker starts it too. The first one's result is refused as too late. This repeats until the tries are used up: paid several times, never done.

</div>
</recall-q>
<recall-q id="r3">

When should a job leave the queue, and what does that cost?

<div slot="answer">

After its result is saved. A crash then repeats work, so a repeat must be harmless. Leaving earlier would lose the job silently.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="fastapi-sse,sqs-visibility-timeout,openai-background-mode,whatwg-server-sent-events"></res-list>
