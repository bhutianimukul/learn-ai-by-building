---
id: 12-production/fallbacks-and-outages
title: Provider outages and fallbacks
build: A chain of two models that says who answered, a circuit breaker with a half-open state in front of each, and one check that every model's reply must pass.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["api-request", "rate-limits"]
widget: fallbacks-and-outages
sources:
  - Microsoft, Azure Architecture Center, Circuit Breaker pattern | https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker | opened 2026-12-26
  - OpenAI Status, write-up of the incident of 10 June 2025 | https://status.openai.com/incidents/01JXCAW3K3JAE0EP56AEZ7CBG3/write-up | 2025-06-10
  - Anthropic, A postmortem of three recent issues | https://www.anthropic.com/research/a-postmortem-of-three-recent-issues | opened 2026-12-26
  - Anthropic, Refusals and fallback | https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback | opened 2026-12-26
  - Anthropic, Server-side fallback | https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback/server-side-fallback | opened 2026-12-26
  - Anthropic, Rate limits | https://platform.claude.com/docs/en/api/rate-limits | opened 2026-12-26
  - AWS, Avoiding fallback in distributed systems | https://builder.aws.com/content/3EuS9Sakq7L3VLQIF3qzfMfke1Y/avoiding-fallback-in-distributed-systems | 2019-12-05
  - Salesforce, Agentforce failover design | https://www.salesforce.com/blog/failover-design/ | 2025-10-02
---

A retry helps when a failure is short. An outage is long: every retry fails, and your users wait for each of them. Then you need somewhere else to send the request, and a way to stop asking the provider that is down. In this lesson you build both: a [[fallback chain|fallback-chain]] and a [[circuit breaker|circuit-breaker]]. Then you switch a provider off and watch. The breaker is the easy half. The harder half is that another model answers, and its answer is not the same.

### What runs on this page

- **Everything is a simulation with a virtual clock.** No model runs, no request is sent, and no vendor was tested.
- **"main" and "backup" are not any vendor's models.** Their speeds are ours.
- **The replies in step 4 were written by us**, to stand in for two models with different habits.

| Part of the simulation | Value |
|---|---|
| Traffic | one question every second |
| main, when it is up | answers in 2 seconds |
| backup, when it is up | answers in 4 seconds |
| A provider that refuses | returns an error after 1 second |
| A provider that hangs | returns nothing. Our [[timeout]] ends the call after 20 seconds |

Backoff, jitter and what to retry are in [Errors, timeouts and retries](#/l/8-building/errors-and-retries). The limit and the deadline shared by all your workers are in [the lesson before this one](#/l/12-production/rate-limits-and-timeouts).

## Predict

main hangs for two minutes. Your code waits 20 seconds, gives up, and asks the backup, which answers in 4. One question arrives every second.

<predict-q id="p-wait" kind="number" answer="24">

How many seconds does the person wait who asks one minute into the outage?

<div slot="reveal">

**24.** 20 for main and 4 for the backup. By that minute, 40 earlier questions have already timed out at main, and your code asks it again all the same.

The fallback works. Everybody gets an answer, and everybody waits 24 seconds for it instead of 2. The chain has no memory. A circuit breaker is that memory.

</div>
</predict-q>

## Play

You hold the switches. The clock moves only when you press Run.

1. Set the main model to **hangs** and press **Run 10 seconds** until the strip turns red. How long did it take?
2. Run a minute more. Then set main back to **up** and keep running. When does main get its traffic back?
3. Set the breaker to **off**. The same outage plays again without it.

<outage-lab id="lab"></outage-lab>

The player follows main's breaker through your run.

<flow-player flow="breaker-turns" input-from="#lab" title="Closed, open, half-open"></flow-player>

## The idea

A chain is a list of models in the order you want to try them. The call fails at the first, so you try the second. Three decisions turn that into something you can run at night.

**Which failures move on?** Ask whose problem it is. If the provider is overloaded, broken or silent, another provider can help. If your request is malformed, the next provider gets the same bad request, and you have hidden a bug.

<predict-q id="p-429" kind="choice">

main answers with a 429: you are over your [[rate limit|rate-limit]] there. Is a call to another provider useful?

- <span data-correct>Yes, for this request. It has its own limit</span>
- No, the request is wrong
- No, the other provider will also say 429

<div slot="reveal">

**Yes, for this request.** The other provider counts separately. But nothing is broken: you sent too much. If it happens every day, the fix is a limiter, not a fallback.

For the same reason this lesson's breaker does not count a 429 as a sign that main is down. That is a choice. Microsoft's example does the opposite, and opens its breaker on 429s from a database, to give it time to recover. One exception, in both designs: a probe that comes back with a 429 did reach a provider that answers. `run_outage` counts it as a success, because a breaker that ignored it would wait for its probe for ever.

</div>
</predict-q>

**When do you stop asking?** A circuit breaker stands in front of each provider and has three states.

| State | Calls to this provider | It changes when |
|---|---|---|
| **Closed** | all of them | too many of the recent calls failed → open |
| **Open** | none. They go to the next model at once | a pause is over → half-open |
| **Half-open** | one, the probe | the probe succeeds → closed. It fails → open again |

<figure class="hand-note">
<svg viewBox="0 0 460 200" role="img" aria-label="Closed goes to open when too many calls fail. Open goes to half-open after a pause. Half-open goes back to closed when the probe is answered, and back to open when it fails.">
  <text x="20" y="44" font-size="22">closed</text>
  <path class="ink" d="M92 38 L330 38 M320 31 L332 38 L320 45"/>
  <text x="132" y="28" font-size="16" class="soft">too many failed</text>
  <text x="344" y="44" font-size="22">open</text>
  <path class="ink" d="M372 56 Q366 104 296 130 M308 118 L294 131 L312 132"/>
  <text x="362" y="104" font-size="16" class="soft">a pause</text>
  <text x="180" y="152" font-size="22">half-open</text>
  <path class="ink hl" d="M178 162 Q226 168 276 161"/>
  <path class="ink" d="M172 134 Q90 116 58 60 M54 76 L57 58 L72 70"/>
  <text x="20" y="128" font-size="16" class="soft">probe ok</text>
  <path class="ink" d="M258 128 Q290 82 340 58 M324 58 L342 57 L332 72"/>
  <text x="204" y="92" font-size="16" class="soft">probe fails</text>
  <text x="20" y="190" font-size="16" class="soft">one user pays for finding out, not all of them</text>
</svg>
</figure>

The name comes from the fuse box: a closed circuit lets current through. It is the words that confuse people, so say it once aloud: **closed is good**.

**What does the second model change?** With a second database replica you get the same rows. With a second model you get another writer. It has other habits of format, other strengths and another price. Text that fits your parser from one can break it from the other. Two habits help: every model's reply passes the same check before you use it, and every answer carries the name of the model that wrote it.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 210" role="img" aria-label="A replica gives the same rows. A second model gives another answer. Same check for both, and keep the name of the one that answered.">
  <text x="14" y="32" font-size="19">second replica:</text>
  <text x="30" y="58" font-size="19">the same rows</text>
  <text x="14" y="98" font-size="19">second model:</text>
  <text x="30" y="124" font-size="19">another writer</text>
  <path class="ink hl" d="M28 134 Q92 140 156 133"/>
  <text x="14" y="172" font-size="16" class="soft">one check for both.</text>
  <text x="14" y="194" font-size="16" class="soft">keep served_by.</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**.

### Step 1: the chain

`scripted` is supplied. It makes a provider that plays back the outcomes you give it. A failure arrives as a `ProviderError` with a `kind`.

<py-cell id="s1-chain" title="Step 1 · try the next one, and say who answered" uses="outage_sim">
<script type="text/x-python" data-part="starter">
ANOTHER_CAN_HELP = {"overloaded", "server_error", "timeout", "rate_limited"}

def ask_chain(prompt, chain):
    failed = []
    for call in chain:
        try:
            text = call(prompt)
        except ProviderError as error:
            if ____:                               # another provider cannot help with this kind
                raise
            failed.append(f"{call.name}: {error.kind}")
            continue
        return {"text": text, "served_by": ____, "failed": failed}
    return {"text": None, "served_by": None, "failed": failed}        # nobody could answer

for outcome in ("a reply", "overloaded", "bad_request"):
    main, backup = scripted("main", outcome), scripted("backup", "a reply")
    try:
        print(f"main: {outcome:<12}", ask_chain("Label this ticket", [main, backup]))
    except ProviderError as error:
        print(f"main: {outcome:<12} raised {error.kind}. The backup was asked {backup.asked} times")
</script>
<script type="text/x-python" data-part="solution">
ANOTHER_CAN_HELP = {"overloaded", "server_error", "timeout", "rate_limited"}

def ask_chain(prompt, chain):
    failed = []
    for call in chain:
        try:
            text = call(prompt)
        except ProviderError as error:
            if error.kind not in ANOTHER_CAN_HELP: # another provider cannot help with this kind
                raise
            failed.append(f"{call.name}: {error.kind}")
            continue
        return {"text": text, "served_by": call.name, "failed": failed}
    return {"text": None, "served_by": None, "failed": failed}        # nobody could answer

for outcome in ("a reply", "overloaded", "bad_request"):
    main, backup = scripted("main", outcome), scripted("backup", "a reply")
    try:
        print(f"main: {outcome:<12}", ask_chain("Label this ticket", [main, backup]))
    except ProviderError as error:
        print(f"main: {outcome:<12} raised {error.kind}. The backup was asked {backup.asked} times")
</script>
<script type="text/x-python" data-part="check">
def _try(*outcomes):
    _calls = [scripted(f"model-{i}", o) for i, o in enumerate(outcomes)]
    try:
        return ask_chain("x", _calls), [c.asked for c in _calls]
    except ProviderError as e:
        return f"raised {e.kind}", [c.asked for c in _calls]
_r, _asked = _try("overloaded", "hello")
assert _r != "raised overloaded", "An overloaded provider made the whole chain fail. The test is the wrong way round: raise when error.kind is NOT in ANOTHER_CAN_HELP."
assert _r["text"] == "hello", f"When the first is overloaded, the second should answer. You returned {_r}."
assert _r["served_by"] == "model-1", f"served_by should name the model that answered: call.name. Yours says {_r['served_by']!r}."
_r, _asked = _try("bad_request", "hello")
assert _r == "raised bad_request" and _asked == [1, 0], f"A malformed request must not travel on. The second provider was asked {_asked[1]} times. Raise when error.kind is not in ANOTHER_CAN_HELP."
_r, _ = _try("timeout", "server_error", "rate_limited")
assert _r["text"] is None and len(_r["failed"]) == 3, f"When all three fail, text is None and failed lists all three. You returned {_r}."
</script>
<div data-hint>The set holds the kinds that another provider can fix. You raise for the others: <code>not in</code>.</div>
<div data-hint>Each provider carries its name in <code>call.name</code>.</div>
</py-cell>

`failed` and `served_by` look like decoration. They are how you find out, a week later, that the backup has been answering everything since Tuesday. Once a breaker is in front, a model that it skips is not called, so it raises nothing and is not in `failed`. `served_by` still names who answered.

### Step 2: when is it too much?

One failure means nothing, so count. `results` holds a pair (time, True or False) for each call that ended. Look at the last 30 seconds. Open when at least half failed, but only once there are 10 results: two failures out of three calls at night are no outage.

<py-cell id="s2-open" title="Step 2 · a share of the recent calls" uses="outage_sim">
<script type="text/x-python" data-part="starter">
def should_open(results, now, window=30, least=10, share=50):
    recent = [ok for t, ok in results if ____]     # only what ended in the last `window` seconds
    failed = recent.count(False)
    return ____                                    # enough results, AND at least `share` in 100 of them failed

# main answered until 61 s. The calls sent from 60 s on hang, and the first of them times out at 80 s.
results = [(t, True) for t in range(50, 62)]
for now in range(80, 90):
    results.append((now, False))
    if should_open(results, now):
        print("open at", now, "s, after", now - 79, "timeouts")
        break
</script>
<script type="text/x-python" data-part="solution">
def should_open(results, now, window=30, least=10, share=50):
    recent = [ok for t, ok in results if t > now - window]     # only what ended in the last `window` seconds
    failed = recent.count(False)
    return len(recent) >= least and failed * 100 >= share * len(recent)

# main answered until 61 s. The calls sent from 60 s on hang, and the first of them times out at 80 s.
results = [(t, True) for t in range(50, 62)]
for now in range(80, 90):
    results.append((now, False))
    if should_open(results, now):
        print("open at", now, "s, after", now - 79, "timeouts")
        break
</script>
<script type="text/x-python" data-part="check">
_old = [(t, False) for t in range(20)] + [(t, True) for t in range(100, 115)]
assert not should_open(_old, 115), "Twenty old failures opened the breaker, although the last 15 calls were fine. Keep only results with t > now - window."
assert not should_open([(1, False), (2, False), (3, True)], 3), "Two failures in three calls opened the breaker. Ask for at least `least` results first: len(recent) >= least."
assert should_open([(t, False) for t in range(10)], 10), "Ten failures out of ten did not open the breaker."
_half = [(t, t % 2 == 0) for t in range(20)]
assert should_open(_half, 19), "10 of 20 failed. That is 50 in 100, and at least 50 is enough. Use >=."
assert not should_open([(t, t % 4 != 0) for t in range(20)], 19), "5 of 20 failed, which is 25 in 100. The breaker should stay closed. Compare the share, failed * 100 with share * len(recent), not the count."
</script>
<div data-hint>A result is recent when <code>t > now - window</code>.</div>
<div data-hint><code>len(recent) >= least and failed * 100 >= share * len(recent)</code></div>
</py-cell>

Open at 85 seconds. The outage began at 60. Twenty of those 25 seconds are the timeout itself: until the first call gives up, nobody knows.

### Step 3: the breaker

`allow` is asked before a call, `record` is told how the call ended. Two gaps, both about half-open. Then `run_outage`, which is supplied, sends 300 questions through a chain with your breaker while main hangs from 60 to 180 seconds.

<py-cell id="s3-breaker" title="Step 3 · closed, open, half-open" uses="outage_sim" needs="s2-open">
<script type="text/x-python" data-part="starter">
class Breaker:
    def __init__(self, cooldown=30):
        self.cooldown = cooldown
        self.state, self.results, self.opened_at = "closed", [], None

    def allow(self, now):
        """May this call go to the provider?"""
        if self.state == "closed":
            return True
        if self.state == "open" and ____:          # has it been open for `cooldown` seconds?
            self.state = "half-open"
            return True                            # this one call is the probe
        return False

    def record(self, ok, now):
        """A call to the provider ended."""
        if self.state == "half-open":              # the probe is back
            self.state = ____
            self.results, self.opened_at = [], now
        elif self.state == "closed":
            self.results.append((now, ok))
            if should_open(self.results, now):
                self.state, self.opened_at = "open", now

run = run_outage(main=[(60, "hangs"), (180, "up")], make_breaker=Breaker)
for turn in run["turns"]:
    print(f"{turn['t']:>4.0f} s   {turn['from']} -> {turn['to']}")
</script>
<script type="text/x-python" data-part="solution">
class Breaker:
    def __init__(self, cooldown=30):
        self.cooldown = cooldown
        self.state, self.results, self.opened_at = "closed", [], None

    def allow(self, now):
        """May this call go to the provider?"""
        if self.state == "closed":
            return True
        if self.state == "open" and now - self.opened_at >= self.cooldown:
            self.state = "half-open"
            return True                            # this one call is the probe
        return False

    def record(self, ok, now):
        """A call to the provider ended."""
        if self.state == "half-open":              # the probe is back
            self.state = "closed" if ok else "open"
            self.results, self.opened_at = [], now
        elif self.state == "closed":
            self.results.append((now, ok))
            if should_open(self.results, now):
                self.state, self.opened_at = "open", now

run = run_outage(main=[(60, "hangs"), (180, "up")], make_breaker=Breaker)
for turn in run["turns"]:
    print(f"{turn['t']:>4.0f} s   {turn['from']} -> {turn['to']}")
</script>
<script type="text/x-python" data-part="check">
_b = Breaker(cooldown=30)
for _t in range(10):
    _b.record(False, _t)
assert _b.state == "open", "Ten failures should open the breaker. Keep the last branch of record as it was."
assert not _b.allow(20), "The breaker opened at 9 s and let a call through at 20 s. Wait for the whole pause: now - self.opened_at >= self.cooldown."
assert _b.allow(39), "The breaker opened at 9 s. At 39 s the pause of 30 seconds is over and one call should go through. Measure from self.opened_at."
assert not _b.allow(39.5), "A second call was let through while the probe is still out. Only one may go."
_b.record(False, 41)
assert _b.state == "open", f"The probe failed, so the breaker should be open again. Yours is {_b.state}."
assert not _b.allow(60) and _b.allow(71), "The probe failed at 41 s and a new pause of 30 seconds starts there: no call at 60 s, one at 71 s. Measure the pause from self.opened_at: now - self.opened_at, not now alone."
_b.record(True, 73)
assert _b.state == "closed", f"The probe was answered, so the breaker should be closed. Yours is {_b.state}."
assert _b.allow(74) and _b.allow(74), "A closed breaker lets every call through."
</script>
<div data-hint>How long it has been open: <code>now - self.opened_at</code>. Compare with <code>self.cooldown</code>.</div>
<div data-hint>The probe decides alone: <code>"closed" if ok else "open"</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="A time line. main breaks at 60 seconds. The breaker opens at 85. main is back at 180. The breaker closes at 217. 25 seconds to notice the outage, 37 to notice the recovery.">
  <path class="ink" d="M16 70 L440 70 M430 63 L442 70 L430 77"/>
  <path class="ink" d="M40 60 L40 80 M104 60 L104 80 M330 60 L330 80 M412 60 L412 80"/>
  <text x="22" y="48" font-size="17">60</text>
  <text x="90" y="48" font-size="17">85</text>
  <text x="314" y="48" font-size="17">180</text>
  <text x="394" y="48" font-size="17">217</text>
  <text x="14" y="24" font-size="16" class="soft">breaks</text>
  <text x="84" y="24" font-size="16" class="soft">opens</text>
  <text x="300" y="24" font-size="16" class="soft">is back</text>
  <text x="390" y="24" font-size="16" class="soft">closes</text>
  <path class="ink hl" d="M40 92 Q72 100 104 92"/>
  <text x="26" y="122" font-size="17">25 s to notice</text>
  <path class="ink hl" d="M330 92 Q371 100 412 92"/>
  <text x="272" y="122" font-size="17">37 s to notice again</text>
</svg>
</figure>

Read the last three lines with the switch in mind. main came back at 180 seconds. The probe sent at 165 was still waiting for its timeout, and failed at 185. That started another pause of 30 seconds, and main got its traffic back at 217.

### Step 4: one check for every model

Your code asks for a label as JSON: `refund`, `delivery`, `account` or `other`. Here are five replies from each model, written by us. main always sends clean JSON. The backup wraps it, talks first, or uses a label of its own.

<py-cell id="s4-gate" title="Step 4 · the same gate for both" uses="outage_sim">
<script type="text/x-python" data-part="starter">
import json

def read_label(text):
    """The label, or None when the reply does not hold one of ours."""
    start, end = text.find("{"), text.rfind("}")
    try:
        label = json.loads(____)["label"].lower()              # only the part from the first { to the last }
    except (ValueError, KeyError, TypeError, AttributeError):
        return None
    return ____                                                # a label that is not in LABELS is no label

for name, replies in REPLIES.items():
    print(name)
    for text in replies:
        print("  ", f"{str(read_label(text)):<10}", repr(text))
</script>
<script type="text/x-python" data-part="solution">
import json

def read_label(text):
    """The label, or None when the reply does not hold one of ours."""
    start, end = text.find("{"), text.rfind("}")
    try:
        label = json.loads(text[start:end + 1])["label"].lower()
    except (ValueError, KeyError, TypeError, AttributeError):
        return None
    return label if label in LABELS else None                  # a label that is not in LABELS is no label

for name, replies in REPLIES.items():
    print(name)
    for text in replies:
        print("  ", f"{str(read_label(text)):<10}", repr(text))
</script>
<script type="text/x-python" data-part="check">
assert read_label('{"label": "refund"}') == "refund", f"Clean JSON should give refund. Yours gives {read_label(chr(123) + chr(34) + 'label' + chr(34) + ': ' + chr(34) + 'refund' + chr(34) + chr(125))!r}. Take text[start:end + 1]: the end of a slice is not included."
assert read_label('Here you are: {"label": "Delivery"} Anything else?') == "delivery", "Text around the JSON should not matter. Cut from the first { to the last }: text[start:end + 1]."
assert read_label('{"label": "money back"}') is None, "'money back' is not one of our labels. Returned as it is, it goes into your database. Return the label only if it is in LABELS, else None."
assert read_label("I cannot tell.") is None, "A reply without JSON gives None."
assert [read_label(r) for r in REPLIES["backup"]] == ["refund", "delivery", "account", None, None], f"For the backup's five replies expect refund, delivery, account, None, None. Yours: {[read_label(r) for r in REPLIES['backup']]}."
</script>
<div data-hint>A slice stops before its end, so the closing brace needs <code>end + 1</code>.</div>
<div data-hint><code>label if label in LABELS else None</code></div>
</py-cell>

`json.loads` alone would have accepted two of the backup's five replies, one of them with the label `money back`. The gate saves two more and stops the wrong one. The last two are still failures. Send them to a person or to the label `other`, and count them per model: that count is how you learn what your fallback is worth.

## Break it

<break-it id="b1">

**Experiment 1: take the breaker out.** The same two minutes of hanging, 300 questions, with the chain alone and then with your breaker.

<predict-q id="b1-p" kind="number" answer="28" tolerance="12">

Without the breaker 120 people wait 24 seconds. With it, how many still do? Guess within 12.

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the chain with and without memory" uses="outage_sim" needs="s2-open,s3-breaker">
<script type="text/x-python" data-part="starter">
for name, make in [("chain only  ", NoBreaker), ("with breaker", Breaker)]:
    s = summary(run_outage(main=[(60, "hangs"), (180, "up")], make_breaker=make))
    print(name, f"by main {s['main']}, by the backup {s['backup']}, by nobody {s['nobody']}, waited over 10 s: {s['over_10_s']}, longest {s['longest']:.0f} s")
</script>
</py-cell>

<div slot="why">

**28.** 26 people asked between 60 and 85 seconds, before the breaker opened. The other 2 were the failed probes.

The longest wait is still 24 seconds. A breaker does not protect the first users of an outage. A shorter timeout does, and so does a deadline: with [10 seconds for the whole request](#/l/12-production/rate-limits-and-timeouts~step-3-pass-the-deadline-down) nobody waits longer than 10.

The breaker also has a price. It sent 157 questions to the backup, not 120, because it noticed the recovery 37 seconds late.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a backup nobody sized.** The backup was set up a year ago with a rate limit of 30 requests a minute. That was plenty: it answered two questions a week. Your traffic is 60 a minute.

<predict-q id="b2-p" kind="choice">

main hangs for two minutes. What happens to the questions sent to the backup?

- They wait in a line and are answered late
- <span data-correct>About half get no answer from anybody</span>
- The breaker sends them back to main

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the backup's own limit" uses="outage_sim">
<script type="text/x-python" data-part="starter">
for limit in (None, 60, 30):
    s = summary(run_outage(main=[(60, "hangs"), (180, "up")], backup_per_minute=limit))
    print(f"backup's limit {str(limit):>4} a minute:  the backup answers {s['backup']:>3}, nobody {s['nobody']:>3}")
</script>
</py-cell>

<div slot="why">

**79 of 157 get nothing.** The outage was main's. The failure was yours. The breaker did its work perfectly, and moved all the traffic to a place that could carry half of it.

Even a limit of exactly 60 a minute loses 11. For 20 seconds after the breaker opens, two groups reach the backup together: new questions, which come at once, and older ones, which have just finished waiting for main. That is two a second.

A real limit is harder still. Anthropic describes a ramp limit: after a sharp increase, requests can be refused "even while you're under" your normal limits. A backup that goes from zero to everything in one second is a sharp increase.

</div>
</break-it>

## In real models

What we expect to last:

- **A chain without a breaker makes every user pay for the same discovery.**
- **A 200 with a bad answer opens no breaker.** Breakers see errors and silence. Quality needs its own watch.
- **The backup must be used before you need it**: with real traffic, a real limit and its own eval score.

### What outages look like from the provider's side

Two write-ups by the vendors themselves show the two shapes to plan for.

**Partial, and long.** On 10 June 2025 a routine system update cut a part of OpenAI's GPU servers off the network. API error rates peaked at about 25%, and the highest impact lasted from 2 to 8 in the morning, Pacific time. A breaker set to 50% would have stayed closed all night, going by that peak. That is fine if the chain moves each failed request on by itself, which is what step 1 does.

**No errors at all.** In August and early September 2025, three bugs "intermittently degraded Claude's response quality". In the worst hour of one of them, 16% of Claude Sonnet 4 requests were affected. The requests were answered. Anthropic writes that its own evaluations "simply didn't capture the degradation users were reporting". No circuit breaker would have noticed. [Quality monitoring](#/l/12-production/quality-monitoring-and-drift), planned later in this module, is the tool for this one.

<right-now checked="2026-12-26">

**What Anthropic's own fallback covers.** <claim-tag kind="documented"></claim-tag> Its API can retry a request on another of its models inside one call. The feature is in beta, and it is for refusals: requests that a safety check declines. The page is explicit: "A rate limit, an overload, or a server error on the first model comes back as usual, with no fallback." For an outage you still need your own chain.

The same docs say what to expect of a second model. The answer "comes from that model, which might be less capable", and a fallback model "usually can't read the first model's thinking". They also advise: "Log each refusal and each response that a fallback model served".

Sources: [Anthropic: refusals and fallback](https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback) · [Anthropic: server-side fallback](https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback/server-side-fallback) · [Anthropic: rate limits](https://platform.claude.com/docs/en/api/rate-limits) · [Anthropic: postmortem of three issues](https://www.anthropic.com/research/a-postmortem-of-three-recent-issues) · [OpenAI: write-up, 10 June 2025](https://status.openai.com/incidents/01JXCAW3K3JAE0EP56AEZ7CBG3/write-up)

</right-now>

One company has published its numbers. Decide first what you would pick as the backup for a model you have tuned your prompts to.

<wild-card id="salesforce-agentforce-failover" ask></wild-card>

**What to do with this as an engineer**

1. Write down, for each feature, what happens when its model is gone: another model, a simpler answer, or an honest message.
2. Run your eval set on the backup now. If the score is too low to show to users, it is not a backup.
3. Ask for a limit on the backup that carries all of your traffic.
4. Send it a small share of real traffic every day, and alert when `served_by` changes.
5. Switch main off on purpose, on a quiet morning, with people watching.

## Go deeper

### The case against fallback

AWS has an article titled "Avoiding fallback in distributed systems". Its argument deserves an answer before you build any of this. Fallback paths run rarely, so their bugs wait: "potentially months or years after their introduction". They run for the first time in the middle of an incident. The article describes a fallback at Amazon that turned a partial outage of the website into a full one, because all servers went from a cache to the same database at once. That is experiment 2.

It also says what to do when you need one anyway: "we exercise it as often as possible in production, so that fallback behaves just as reliably and predictably as the primary mode of operating."

For models this has a concrete form. Give the backup 1 to 5 in 100 of normal traffic, all the time. You then know its error rate, its latency and its eval score this week. Its limit has been tested, and nobody has to remember how it works.

### How much does a second provider add?

If each provider is up 99% of the time and they fail independently, both are down together in 1% of 1%. Independence is the whole claim. Two models from one vendor share its login, its network and its status page. Two vendors can share a cloud region, and they always share your own gateway and your last deploy.

`shared_down` is the share of time in which something common to all of them is broken.

<py-cell id="d1-up" title="Exercise · availability of a chain" uses="outage_sim">
<script type="text/x-python" data-part="starter">
def chain_up(ups, shared_down=0.0):
    """The share of time in which at least one provider answers."""
    all_down = 1.0
    for up in ups:
        all_down *= ____                           # this one is down as well
    return (1 - shared_down) * ____                # the shared part works, AND not all of them are down

MONTH = 30 * 24 * 60                               # minutes
for label, ups, shared in [("one provider at 99%", [0.99], 0), ("two, independent", [0.99, 0.99], 0), ("two, sharing 0.5%", [0.99, 0.99], 0.005)]:
    print(f"{label:<22} down {(1 - chain_up(ups, shared)) * MONTH:>5.0f} minutes a month")
</script>
<script type="text/x-python" data-part="solution">
def chain_up(ups, shared_down=0.0):
    """The share of time in which at least one provider answers."""
    all_down = 1.0
    for up in ups:
        all_down *= 1 - up                         # this one is down as well
    return (1 - shared_down) * (1 - all_down)      # the shared part works, AND not all of them are down

MONTH = 30 * 24 * 60                               # minutes
for label, ups, shared in [("one provider at 99%", [0.99], 0), ("two, independent", [0.99, 0.99], 0), ("two, sharing 0.5%", [0.99, 0.99], 0.005)]:
    print(f"{label:<22} down {(1 - chain_up(ups, shared)) * MONTH:>5.0f} minutes a month")
</script>
<script type="text/x-python" data-part="check">
_v = chain_up([0.9, 0.8])
assert min(abs(_v - 0.72), abs(_v - 0.28)) > 1e-9, "You multiplied the chances of being up: 0.9 × 0.8. A chain needs only one of them. Multiply the chances of being down, 1 - up, then take the rest."
assert abs(_v - 0.02) > 1e-9, "0.02 is the share of time in which both are down. The chain is up for the rest: 1 - all_down."
assert abs(_v - 0.98) < 1e-9, f"At 90% and 80%, both are down in 0.1 × 0.2 = 2% of the time, so the chain is up 98%. Yours says {_v:.3f}."
assert abs(chain_up([0.99]) - 0.99) < 1e-9, "A chain of one is as good as its one provider."
assert abs(chain_up([0.9, 0.8], 0.1) - 0.882) < 1e-9, f"With a shared part that is down 10% of the time: 0.9 × 0.98 = 0.882. Yours says {chain_up([0.9, 0.8], 0.1):.3f}."
</script>
<div data-hint>A provider that is up with share <code>up</code> is down with share <code>1 - up</code>.</div>
</py-cell>

432 minutes, 4 minutes, 220 minutes. Half a percent of shared trouble eats half of the gain. The availability figures are examples, not any vendor's.

### Late results

In step 3 nothing arrived late, because the pause (30 seconds) was longer than the timeout (20). Choose a pause of 5 and calls sent before the breaker opened are still out when the probe leaves. One of them times out. `record` is told "failed", the state is half-open, and the breaker believes it was the probe.

The cure is a ticket. Each period between two changes of state gets a number. `allow` hands it out, and a result counts only if its number is still the current one.

<py-cell id="d2-ticket" title="Exercise · which call was the probe?" uses="outage_sim">
<script type="text/x-python" data-part="starter">
class TicketBreaker(Breaker):                      # the supplied Breaker works as yours does
    period = 1

    def allow(self, now):
        """A ticket when the call may go, None when it may not."""
        before = self.state
        yes = super().allow(now)
        if self.state != before:
            self.period += 1                       # a new period begins
        return self.period if yes else None

    def record(self, ok, now, ticket):
        if ____:                                   # this call began in an earlier period
            return
        before = self.state
        super().record(ok, now)
        if self.state != before:
            self.period += 1

b = TicketBreaker(cooldown=5)
tickets = [b.allow(t) for t in range(12)]          # twelve calls leave while the breaker is closed
for t in range(10):
    b.record(False, t, tickets[t])
probe = b.allow(14)
print("ten failures, then a pause:", b.state, " probe has ticket", probe)
b.record(False, 15, tickets[11])                   # an old call times out now
print("after the late failure:    ", b.state)
b.record(True, 16, probe)
print("after the probe's answer:  ", b.state)
</script>
<script type="text/x-python" data-part="solution">
class TicketBreaker(Breaker):                      # the supplied Breaker works as yours does
    period = 1

    def allow(self, now):
        """A ticket when the call may go, None when it may not."""
        before = self.state
        yes = super().allow(now)
        if self.state != before:
            self.period += 1                       # a new period begins
        return self.period if yes else None

    def record(self, ok, now, ticket):
        if ticket != self.period:                  # this call began in an earlier period
            return
        before = self.state
        super().record(ok, now)
        if self.state != before:
            self.period += 1

b = TicketBreaker(cooldown=5)
tickets = [b.allow(t) for t in range(12)]          # twelve calls leave while the breaker is closed
for t in range(10):
    b.record(False, t, tickets[t])
probe = b.allow(14)
print("ten failures, then a pause:", b.state, " probe has ticket", probe)
b.record(False, 15, tickets[11])                   # an old call times out now
print("after the late failure:    ", b.state)
b.record(True, 16, probe)
print("after the probe's answer:  ", b.state)
</script>
<script type="text/x-python" data-part="check">
def _start():
    _b = TicketBreaker(cooldown=5)
    _t = [_b.allow(i) for i in range(12)]
    for i in range(10):
        _b.record(False, i, _t[i])
    return _b, _t
_b, _t = _start()
assert _b.state == "open", "Ten failures with the current ticket should open the breaker. Yours ignored them. Return only when the ticket is different from self.period."
_p = _b.allow(14)
_b.record(False, 15, _t[11])
assert _b.state == "half-open", f"A call from before the outage was noticed failed while the probe was out, and your breaker is now {_b.state}. Ignore results whose ticket is not self.period."
_b.record(True, 15.5, _t[10])
assert _b.state == "half-open", "A late success is not the probe either. Compare the tickets, whatever the result was."
_b.record(True, 16, _p)
assert _b.state == "closed", f"The probe was answered, so the breaker should close. Yours is {_b.state}."
</script>
<div data-hint>The current number is <code>self.period</code>. A call from another period has another <code>ticket</code>.</div>
</py-cell>

### Choosing the numbers

| Setting | Too small | Too large |
|---|---|---|
| Timeout | Slow, healthy replies count as failures | Every discovery is slow: 20 of the first 25 seconds |
| Window and least number of calls | A quiet night opens it by accident | Old successes hide a new outage |
| Share of failures | It opens on ordinary bad luck | A partial outage never opens it |
| Pause | Probes hit a provider that is trying to recover | The backup keeps the traffic long after the recovery |

Two refinements are common. Let the probe have a shorter timeout than normal calls, as the 185-second line in step 3 suggests. And lengthen the pause after each failed probe: Microsoft's page describes starting with a few seconds and going up to a few minutes.

A model adds a third. A healthy long reply can take minutes, so "20 seconds without an answer" is no sign of illness. Stream, and let the timeout apply to the first text.

### The prompt is part of the fallback

A prompt that you tuned on main is a fit to main. Before an outage, prepare for each model in the chain:

- **its own prompt version**, tested on the same eval set. [Prompt versioning](#/l/8-building/prompt-versioning) shows how to store both.
- **its own limits**: how much text it can read, and how long its reply may be.
- **the conversation so far**, in a form it can read. Tool requests, their ids and hidden thinking are in the first vendor's format.
- **the price**. A dearer backup for an hour is cheap. One that nobody noticed for a month is not.

And decide where to switch. Between two conversations is easy. In the middle of one, the user meets a different voice. In the middle of an agent's task, the second model inherits a plan that it did not make, and actions that have already happened must not happen twice.

### Where the breaker's state lives

One breaker per process is the usual start. Each of your 40 workers then discovers the outage alone, and each needs 10 results before it may open. With little traffic per worker that takes minutes. Sharing the counts in a store finds it sooner and adds a store that can fail. A gateway through which all calls pass sees all results, and one breaker there is enough.

Have a manual switch too. The status page, or a colleague at the vendor, can know before your counts do.

### Common bugs

- **Retries inside the chain.** The SDK tries main three times before your chain hears about it. Three timeouts of 20 seconds, and then the backup. Set the SDK's retries to zero or one in a chain.
- **The user's own mistakes open the breaker.** Somebody sends 400s in a loop, each counts as a failure, and everybody is moved to the backup. Count only failures that are the provider's.
- **One breaker for all models of a vendor, or one per prompt.** An outage can hit a single model. The first is too coarse, and the second never collects ten results.
- **A cached answer hides who wrote it.** An answer from the backup is stored and served for a week after the outage. Put the model's name in the cache key or in the entry.
- **The breaker flips all evening.** At a failure rate near the threshold it opens, closes and opens again. Lengthen the pause after each failed probe, or ask for several good probes before closing.

### Harder exercises

1. In Play, let main refuse and let the backup hang. Who waits, how long, and what do the two breakers do?
2. Change `Breaker` so that three probes in a row must succeed before it closes. How much later does main get its traffic back in the run of step 3?
3. Give the probe a timeout of 5 seconds in `run_outage`. When does main get its traffic back now?
4. Add a deadline of 10 seconds to `ask_chain`. If main has used 8 of them, should the backup be asked?
5. main is up, but one label in five is now wrong. Which part of this lesson could notice? Sketch a breaker on the share of replies that `read_label` rejects, and name what it still misses.

### Interview questions

**Your model provider goes down. What do your users see?**
For the first seconds, a wait of one timeout. Then the breaker opens and requests go straight to a second model, whose replies pass the same validation. If that is down or over its limit too, an honest message or a simpler feature. I would also say what we do not promise: the second model's answers score differently, and we know by how much.

**What does the half-open state protect against?**
Two things. Users: one of them pays for finding out whether the provider is back, not all. And the provider: a service that is recovering is not hit by the full traffic at once.

**Why might a breaker never open in a real outage?**
Many outages are partial. At 25% errors a threshold of 50% is not reached. Or replies are slow but not failed, or they are wrong with status 200. Per-request fallback handles the first, deadlines the second, and quality monitoring the third.

**Is falling back to another model the same as failing over to a replica?**
No. A replica holds the same data and gives the same answer. Another model writes a different answer, so format, quality, cost and limits all change. The same model at a second host is closer to a replica. That is what Salesforce describes: OpenAI's models, served by OpenAI first and by Azure as the backup.

**Would you always add a second provider?**
No. It is a second integration, a second prompt to maintain and a path that rots if it is not used. For an internal tool, "try again in an hour" may be the better design. I would decide from what an hour of outage costs, and then use the backup daily.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the three states of a circuit breaker and what lets it move from each to the next.

<div slot="answer">

Closed: all calls go through. Too many recent failures open it. Open: no calls go through. After a pause it becomes half-open. Half-open: one probe goes. If it is answered the breaker closes, and if it fails the breaker opens for another pause.

</div>
</recall-q>
<recall-q id="r2" answer="24">

main hangs, your timeout is 20 seconds and the backup needs 4. How long does each user wait with a chain and no breaker, and who still waits that long with one?

<div slot="answer">

24 seconds, every one of them. With a breaker, only those who asked before it opened, and the probes: 28 people and not 120 in the simulation.

</div>
</recall-q>
<recall-q id="r3">

The breaker worked and half of your users still got no answer. What was forgotten?

<div slot="answer">

The backup's own rate limit. It has to carry all the traffic, and a sudden jump can be refused even below the limit. Send it a share of real traffic every day.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="azure-circuit-breaker,aws-avoiding-fallback,openai-june-2025-writeup,anthropic-three-issues-postmortem,anthropic-refusals-fallback,anthropic-server-side-fallback,salesforce-failover-design"></res-list>
