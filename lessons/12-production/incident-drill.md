---
id: 12-production/incident-drill
title: Break it on purpose
build: A drill. One service breaks in three ways: a cost spike, a quality drop and an outage. You find each cause from the traces, test it with a fix, and write the postmortem.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: []
widget: incident-drill
sources:
  - Google, Site Reliability Engineering, chapter 15: Postmortem Culture | https://sre.google/sre-book/postmortem-culture/ | opened 2026-12-26
  - Google, Site Reliability Engineering, chapter 12: Effective Troubleshooting | https://sre.google/sre-book/effective-troubleshooting/ | opened 2026-12-26
  - Google, Site Reliability Engineering, appendix D: Example Postmortem | https://sre.google/sre-book/example-postmortem/ | opened 2026-12-26
  - Google, The Site Reliability Workbook, chapter 10: Postmortem Culture | https://sre.google/workbook/postmortem-culture/ | opened 2026-12-26
  - Google, Site Reliability Engineering, chapter 28: Accelerating SREs to On-Call | https://sre.google/sre-book/accelerating-sre-on-call/ | opened 2026-12-26
---

Your alerts work, your traces are complete, and tonight something breaks. Can you find it? That takes practice, and real customers are a bad place to start. So you will break a service on purpose, three times, and solve it with the records it left behind.

It joins what you know: [traces](#/l/12-production/traces), [alerts](#/l/12-production/alerts-worth-waking-for) and [rollback](#/l/12-production/cicd-canary-and-rollback).

### What runs on this page

Everything is a **simulation**. An invented plant shop has an assistant that answers 12 questions a minute, from 10:00 to 14:00. No model runs. The faults, prices, durations and verdicts are ours. Every answer is graded, and the grade is always right, which no real judge is. The traces have the shape of the traces lesson: a list of spans, one per step.

## Predict

At 11:50 a new prompt goes live, for customers who use the chat. At 12:00 requests start to fail. At 12:06 the pager goes off. You compare the failed requests with the time before:

| | Share of the extra failures |
|---|---|
| New prompt (v12) | 70% |
| Old prompt (v11) | 30% |

<predict-q id="p-blame" kind="choice">

What does this table say about the new prompt?

- It causes most of the failures. Roll it back
- <span data-correct>Nothing yet. You need to know how much of the traffic it has</span>
- It is innocent, because the old prompt fails too

<div slot="reveal">

**Nothing yet.** Seven of ten questions come by chat, so the new prompt serves about 70% of the traffic. With 70% of the failures it fails exactly as often as the old one. A cause would hold *more* than its share of the traffic.

That does not clear it completely: beside another cause, it could still add some failures.

</div>
</predict-q>

## Play

Three incidents, A to C. For each one you have what the person on call has: a signal, a list of recent changes, and the traces.

1. Take **A**. Read the graph: when did it start? Then split the change by one field after another, until one value holds nearly all of it.
2. Compare the two traces. What is different?
3. Choose a fix. It goes live 15 minutes after somebody noticed. Did the graph come back?
4. Now **B** and **C**. In one of them, the change that matters is not from today.

<drill-room id="room"></drill-room>

The player solves the incident you have open, step by step. Try it alone first.

<flow-player flow="one-incident" input-from="#room" title="From a signal to a tested cause"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 290" role="img" aria-label="Five steps: when did it start, who has it, what differs in one trace, undo it and see if the signal comes back, write it down.">
  <text x="12" y="34" font-size="20">1 when did it start?</text>
  <text x="12" y="74" font-size="20">2 who has it?</text>
  <text x="12" y="114" font-size="20">3 what differs in</text>
  <text x="34" y="138" font-size="20">one trace?</text>
  <text x="12" y="178" font-size="20">4 undo it. does the</text>
  <text x="34" y="202" font-size="20">signal come back?</text>
  <path class="ink hl" d="M12 210 Q100 217 196 209"/>
  <text x="12" y="244" font-size="20">5 write it down</text>
  <text x="12" y="276" font-size="16" class="soft">1-3: a suspect. 4: a cause.</text>
</svg>
</figure>

A diagnosis is a search through a long list of suspects. Five questions shorten it.

1. **When did it start?** Not when somebody noticed. Changes made after the start are innocent.
2. **Who has it?** [[Split the change|change-split]] by every field you log: topic, channel, versions, what the search found. Look for a field where one value holds almost all of the change and the others hold almost none.
3. **What differs in one trace?** Put an affected trace beside a usual one of the same kind. The difference shows *how* it fails.
4. **Does undoing it help?** Until then you have a suspect. Now you have a test.
5. **What do we write down?** The [[postmortem]].

This is `git bisect` with traffic instead of commits: each split throws away suspects. The comparison stops here: `bisect` can run every commit again, and an incident happens once. A field that you did not log is a question you cannot ask.

<predict-q id="p-model" kind="number" answer="0" tolerance="5">

In incident B half of the requests use a new model version. It holds 49% of the drop in quality, the old version 51%. If you roll the new model back, about how many percent of the drop go away?

<div slot="reveal">

**About 0.** Both versions got worse by the same amount, so the cause sits in something they share. A [canary](#/l/12-production/cicd-canary-and-rollback) gives you this comparison for free: some requests did not get the change.

</div>
</predict-q>

One rule stands above the five steps. If users are being hurt now and a safe undo exists, use it first and search later. Google's book on running services says: "Stopping the bleeding should be your first priority". It adds that you should keep the evidence, such as logs.

<figure class="hand-note">
<svg viewBox="0 0 500 170" role="img" aria-label="Two pictures. A suspect: two bars of equal height, both groups have the problem. A cause: one tall bar and one flat bar, only one group has it.">
  <text x="14" y="30" font-size="18">old model / new model</text>
  <path class="ink" d="M40 120 L40 62 L76 62 L76 120 M96 120 L96 64 L132 64 L132 120 M24 120 L150 120"/>
  <text x="20" y="150" font-size="17" class="soft">same in both: look elsewhere</text>
  <text x="256" y="30" font-size="18">4 pages found / 0 found</text>
  <path class="ink" d="M282 120 L282 117 L318 117 L318 120 M266 120 L392 120"/>
  <path class="ink hl" d="M338 120 L338 46 L374 46 L374 120"/>
  <text x="262" y="150" font-size="17" class="soft">one has it: open a trace</text>
</svg>
</figure>

## Code along

Loaded for you: `incident(name)` returns the traces of incident A, B or C. `INCIDENTS[name]` holds its `signal` ("cost", "good" or "errors") and the minute it was `noticed`. Minutes count from midnight, so 600 is 10:00, and `clock(600)` prints it.

### Step 1: one trace, one row

You cannot average a tree. Turn each trace into one flat row first. The price is invented: per million tokens $1 to read, $0.10 to read from the cache, $5 to write. The recorded input count includes the cached tokens.

<py-cell id="s1-row" title="Step 1 · add up the spans" uses="drill_desk">
<script type="text/x-python" data-part="starter">
def totals(trace):
    calls = [s["attributes"] for s in trace["spans"] if s["name"].startswith("chat")]
    read = sum(a["gen_ai.usage.input_tokens"] for a in calls)
    cached = sum(a["gen_ai.usage.cache_read.input_tokens"] for a in calls)
    written = sum(a["gen_ai.usage.output_tokens"] for a in calls)
    dollars = (____ * 1.00 + cached * 0.10 + written * 5.00) / 1_000_000
    return {"calls": ____, "read": read, "cached": cached, "written": written, "cost": dollars}

traces = incident("A")
for t in (traces[0], traces[1201]):
    print(clock(t["minute"]), totals(t))
</script>
<script type="text/x-python" data-part="solution">
def totals(trace):
    calls = [s["attributes"] for s in trace["spans"] if s["name"].startswith("chat")]
    read = sum(a["gen_ai.usage.input_tokens"] for a in calls)
    cached = sum(a["gen_ai.usage.cache_read.input_tokens"] for a in calls)
    written = sum(a["gen_ai.usage.output_tokens"] for a in calls)
    dollars = ((read - cached) * 1.00 + cached * 0.10 + written * 5.00) / 1_000_000
    return {"calls": len(calls), "read": read, "cached": cached, "written": written, "cost": dollars}

traces = incident("A")
for t in (traces[0], traces[1201]):
    print(clock(t["minute"]), totals(t))
</script>
<script type="text/x-python" data-part="check">
_t = totals(incident("A")[0])
assert abs(_t["cost"] - 0.00854) > 1e-6, f"You charged the 6,000 cached tokens twice: once at $1 and once at $0.10. The full price is for read - cached. Yours is ${_t['cost']:.5f}."
assert abs(_t["cost"] - 0.00254) < 1e-9, f"The first trace reads 7,000 tokens, 6,000 of them cached, and writes 188: (1,000 x 1 + 6,000 x 0.1 + 188 x 5) / 1,000,000 = $0.00254. Yours is ${_t['cost']:.5f}."
assert _t["calls"] == 1, f"calls is the number of chat spans: len(calls). Yours is {_t['calls']}."
_o = next(t for t in incident("A") if len(t["spans"]) > 3)
assert totals(_o)["calls"] == 2, f"A question about an order makes two model calls. You counted {totals(_o)['calls']}. Do not count the search or the tool."
</script>
<div data-hint>The full price applies to the tokens that did not come from the cache.</div>
<div data-hint><code>(read - cached)</code> and <code>len(calls)</code>.</div>
</py-cell>

Same kind of question, same number of tokens, three times the price: $0.00254 and $0.00779. The supplied `row(trace)` does this and adds the fields to split by.

### Step 2: when did it start?

A signal is never flat. So measure how far it moves in a normal hour, and look for the first ten minutes outside twice that distance. One jump can be luck: ask for two in a row.

<py-cell id="s2-start" title="Step 2 · find the start" uses="drill_desk">
<script type="text/x-python" data-part="starter">
def start_of(rows, signal):
    points = by_ten_minutes(rows, signal)              # [(600, mean), (610, mean), ...]
    hour = [v for _, v in points[:6]]                  # 10:00 to 11:00 was normal
    middle = sum(hour) / 6
    band = 2 * max(abs(v - middle) for v in hour)
    outside = [____ for _, v in points]                # up or down: both count
    for i in range(6, len(points) - 1):
        if ____:
            return points[i][0]

for name in "ABC":
    rows, signal = [row(t) for t in incident(name)], INCIDENTS[name]["signal"]
    begin = start_of(rows, signal)
    print(name, signal, "started", begin and clock(begin), "noticed", clock(INCIDENTS[name]["noticed"]))
</script>
<script type="text/x-python" data-part="solution">
def start_of(rows, signal):
    points = by_ten_minutes(rows, signal)              # [(600, mean), (610, mean), ...]
    hour = [v for _, v in points[:6]]                  # 10:00 to 11:00 was normal
    middle = sum(hour) / 6
    band = 2 * max(abs(v - middle) for v in hour)
    outside = [abs(v - middle) > band for _, v in points]      # up or down: both count
    for i in range(6, len(points) - 1):
        if outside[i] and outside[i + 1]:
            return points[i][0]

for name in "ABC":
    rows, signal = [row(t) for t in incident(name)], INCIDENTS[name]["signal"]
    begin = start_of(rows, signal)
    print(name, signal, "started", begin and clock(begin), "noticed", clock(INCIDENTS[name]["noticed"]))
</script>
<script type="text/x-python" data-part="check">
def _fake(values):
    return [{"minute": 600 + 10 * i, "x": v} for i, v in enumerate(values)]
_quiet = [10, 11, 10, 9, 10, 10]
_got = start_of(_fake(_quiet + [10] * 4 + [20] * 14), "x")
assert _got == 700, f"The value jumps from 10 to 20 at minute 700 and stays there. You returned {_got}."
_got = start_of(_fake(_quiet + [10] * 4 + [2] * 14), "x")
assert _got == 700, f"A fall counts too: here the value drops from 10 to 2 at minute 700. You returned {_got}. Use abs(v - middle)."
_got = start_of(_fake(_quiet + [20] + [10] * 6 + [20] * 11), "x")
assert _got == 730, f"One high point at minute 660 is luck. The change that stays begins at 730. You returned {_got}. Both this point and the next must be outside."
</script>
<div data-hint>Distance from the middle, compared with the band: <code>abs(v - middle) > band</code>.</div>
<div data-hint><code>if outside[i] and outside[i + 1]:</code></div>
</py-cell>

A started at 11:20 and was noticed at 12:40, 80 minutes later. B took 70 minutes to notice. C took 6: it is the only one with an alert.

### Step 3: who has it?

For every value of a field, compare what it did with what it usually does. The difference is its part of the change. All parts add up to 100%.

<py-cell id="s3-split" title="Step 3 · split the change" uses="drill_desk">
<script type="text/x-python" data-part="starter">
def parts(before, after, field, signal):
    out = {}
    for value in sorted({r[field] for r in after}):
        now = [r[signal] for r in after if r[field] == value and r[signal] is not None]
        usual = average([r for r in before if r[field] == value], signal)
        if usual is None:                              # a new version has no past
            usual = average(before, signal)
        out[value] = ____                              # what it did, minus what this many rows usually do
    total = sum(out.values())
    return {value: round(part / total, 2) for value, part in out.items()}

for name in "ABC":
    signal = INCIDENTS[name]["signal"]
    rows = [row(t) for t in incident(name)]
    begin = started(rows, signal)
    before = [r for r in rows if r["minute"] < begin]
    after = [r for r in rows if begin <= r["minute"] < begin + 60]
    print(name, signal)
    for field in ("topic", "channel", "model", "prompt", "passages", "tool tries"):
        print(f"   {field:11}", parts(before, after, field, signal))
</script>
<script type="text/x-python" data-part="solution">
def parts(before, after, field, signal):
    out = {}
    for value in sorted({r[field] for r in after}):
        now = [r[signal] for r in after if r[field] == value and r[signal] is not None]
        usual = average([r for r in before if r[field] == value], signal)
        if usual is None:                              # a new version has no past
            usual = average(before, signal)
        out[value] = sum(now) - len(now) * usual       # what it did, minus what this many rows usually do
    total = sum(out.values())
    return {value: round(part / total, 2) for value, part in out.items()}

for name in "ABC":
    signal = INCIDENTS[name]["signal"]
    rows = [row(t) for t in incident(name)]
    begin = started(rows, signal)
    before = [r for r in rows if r["minute"] < begin]
    after = [r for r in rows if begin <= r["minute"] < begin + 60]
    print(name, signal)
    for field in ("topic", "channel", "model", "prompt", "passages", "tool tries"):
        print(f"   {field:11}", parts(before, after, field, signal))
</script>
<script type="text/x-python" data-part="check">
_b = [{"v": "big", "x": 10}] * 8 + [{"v": "small", "x": 1}] * 2
_a = [{"v": "big", "x": 10}] * 8 + [{"v": "small", "x": 6}] * 2
_got = parts(_b, _a, "v", "x")
assert _got != {"big": 0.87, "small": 0.13}, "You used the totals of today. The big group costs most today, and it always did. Subtract what the same number of rows usually cost: len(now) * usual."
assert _got == {"big": 0.0, "small": 1.0}, f"Here only 'small' changed, from 1 to 6, so it holds the whole change: {{'big': 0.0, 'small': 1.0}}. Yours is {_got}."
_got = parts(_b, _a * 3 + [{"v": "big", "x": 20}] * 3, "v", "x")
assert _got == {"big": 0.5, "small": 0.5}, f"With more rows after than before, 'usual' must be multiplied by the number of rows NOW. Expected half and half, yours is {_got}."
</script>
<div data-hint>Rows of this value now: <code>len(now)</code>. Each usually has <code>usual</code>.</div>
<div data-hint><code>sum(now) - len(now) * usual</code></div>
</py-cell>

Read each block for a value near 1.0 that stands beside values near 0:

- **A**: prompt v12 holds all of it. So does chat, because only chat got v12. Orders hold 0.63, but they always were the most expensive topic.
- **B**: returns hold 0.99, and requests with 0 passages found hold 0.97.
- **C**: orders hold everything (1.01: another group fell a little), and so do requests with 3 tool tries.

A field with one single value, such as `passages` in A, always says 1.0. That tells you nothing.

### Step 4: test the cause, count the damage

You now have a suspect for each incident. `FIXES` lists four ways back: `prompt`, `model`, `index` and `app`, the build from yesterday. Choose one per incident. Then compute the damage: what happened between start and fix, minus what usually would have.

<py-cell id="s4-fix" title="Step 4 · undo it, and count" uses="drill_desk">
<script type="text/x-python" data-part="starter">
print("changes before C:", *INCIDENTS["C"]["changes"], sep="\n   ")
my_fix = {"A": "____", "B": "____", "C": "____"}       # prompt, model, index or app

def damage(rows, signal, begin, end):
    usual = average([r for r in rows if r["minute"] < begin], signal)
    hit = [r[signal] for r in rows if begin <= r["minute"] < end and r[signal] is not None]
    return ____

for name, about in INCIDENTS.items():
    signal, at = about["signal"], about["noticed"] + 15
    rows = [row(t) for t in incident(name, my_fix[name], at)]
    begin = started(rows, signal)
    usual = average([r for r in rows if r["minute"] < begin], signal)
    now = average([r for r in rows if at <= r["minute"] < at + 30], signal)
    print(f"{name} {signal}: usual {usual:.4f}, after the fix {now:.4f}. "
          f"{at - begin} minutes, damage {damage(rows, signal, begin, at):.1f}")
</script>
<script type="text/x-python" data-part="solution">
print("changes before C:", *INCIDENTS["C"]["changes"], sep="\n   ")
my_fix = {"A": "prompt", "B": "index", "C": "app"}     # prompt, model, index or app

def damage(rows, signal, begin, end):
    usual = average([r for r in rows if r["minute"] < begin], signal)
    hit = [r[signal] for r in rows if begin <= r["minute"] < end and r[signal] is not None]
    return sum(hit) - len(hit) * usual

for name, about in INCIDENTS.items():
    signal, at = about["signal"], about["noticed"] + 15
    rows = [row(t) for t in incident(name, my_fix[name], at)]
    begin = started(rows, signal)
    usual = average([r for r in rows if r["minute"] < begin], signal)
    now = average([r for r in rows if at <= r["minute"] < at + 30], signal)
    print(f"{name} {signal}: usual {usual:.4f}, after the fix {now:.4f}. "
          f"{at - begin} minutes, damage {damage(rows, signal, begin, at):.1f}")
</script>
<script type="text/x-python" data-part="check">
_why = {"A": "In A, the version that holds the whole change is prompt v12.", "B": "In B, the search finds 0 passages for returns. Which change touched what the search can find?",
        "C": "In C, get_order is tried 3 times. No change of today touched that. Which way back undoes code from yesterday?"}
for _n in "ABC":
    assert my_fix[_n] in FIXES, f"Choose one of prompt, model, index or app for {_n}."
    _at = INCIDENTS[_n]["noticed"] + 15
    _r = [row(t) for t in incident(_n, my_fix[_n], _at)]
    _s = INCIDENTS[_n]["signal"]
    _u, _w = average([r for r in _r if r["minute"] < 680], _s), average([r for r in _r if _at <= r["minute"] < _at + 30], _s)
    assert abs(_w - _u) < 0.02 and (_n != "A" or _w < 0.004), f"After your fix, {_n} did not come back: usual {_u:.4f}, now {_w:.4f}. {_why[_n]}"
_r = [{"minute": 600, "x": 1}, {"minute": 601, "x": 1}, {"minute": 610, "x": 4}, {"minute": 611, "x": 2}, {"minute": 620, "x": 9}]
_d = damage(_r, "x", 610, 620)
assert _d != 6, "That is everything that happened. The damage is only what came on top: subtract len(hit) * usual."
assert _d == 4, f"Usual is 1. In the incident two rows had 4 and 2, so 4 came on top. Yours is {_d}."
</script>
<div data-hint>Damage is Step 3 again, for all rows at once.</div>
<div data-hint><code>sum(hit) - len(hit) * usual</code>. The fixes are prompt for A, index for B and app for C.</div>
</py-cell>

All three signals came back. The damage: A cost $6.30 extra in 95 minutes, B gave about 151 more bad answers than usual in 85 minutes, and C lost about 116 requests in 21 minutes.

C deserves a second look. At 12:00 the warehouse began its stock count, and the order service stopped answering. That was the [[trigger|incident-trigger]]. But since yesterday's build, `get_order` is tried 3 times, and each try waits 3 seconds. That makes 9 seconds, and a request is given up after 8. Yesterday's code was the weakness. It waited 20 hours for a slow day.

### Step 5: write it

Now the part that is most often skipped. Write the postmortem of C.

<design-canvas id="pm-c" noun="postmortem" sketch="no" placeholder="Summary, in two sentences. Impact, in numbers. Timeline. Trigger. Causes. How it was noticed. What helped. What we change: each with one owner and a date…">

You know: changes as listed above. Stock count from 12:00. Pager at 12:06. Back to build 87 at 12:21. 252 requests came in between, and 118 of them failed. About 2 failures would have been normal. After the fix nothing failed, but until 13:30 customers who asked about an order were told that it could not be looked up.

</design-canvas>

<scoring-guide for="pm-c">

One point for each yes.

1. The impact has a number, a duration, and says who was hit: people who asked about an order.
2. The timeline has the start (12:00), not only the pager (12:06).
3. Trigger and cause are separate: the stock count, and 3 tries of 3 seconds under a limit of 8.
4. It says that the prompt of 11:50 was checked and is innocent.
5. No sentence is about a person who "should have".
6. It says that build 87 stopped the failures and did not bring the orders back.
7. At least one action prevents this, and at least one makes the next one visible earlier or smaller.
8. Every action has one owner and a date.

Six or more is a good postmortem.

</scoring-guide>

## Break it

<break-it id="b1">

**Experiment 1: roll back the last change.** It is the reflex of every on-call engineer, and often right. In C the last change was prompt v12, at 11:50. It even holds 70% of the failures.

<predict-q id="p-last" kind="choice">

Without any fix, 158 requests fail in the 30 minutes after 12:21. How many fail if you roll the prompt back at 12:21?

- About 47: the prompt held 70% of the failures
- <span data-correct>158</span>
- 0

<div slot="reveal">

**158.** Not one fewer.

</div>
</predict-q>

<py-cell id="b1-last" title="Three choices at 12:21" uses="drill_desk">
<script type="text/x-python" data-part="starter">
for fix in (None, "prompt", "app"):
    rows = [row(t) for t in incident("C", fix, 741)]
    after = [r for r in rows if 741 <= r["minute"] < 771]
    failed, bad = sum(r["errors"] for r in after), sum(r["good"] == 0 for r in after)
    print(f"{FIXES.get(fix, 'do nothing'):22} failed {failed:3}   bad answers {bad:3}   of {len(after)}")
</script>
</py-cell>

<div slot="why">

"It started after the change" is true for every earlier change. The prompt had 70% of the failures because it had 70% of the traffic.

Rolling back was still a fair first move: fast, safe, and it gave information. When the signal does not move, cross the suspect out and go on.

Look at the last line too. The right fix turned 158 failures into 152 bad answers: "I could not look up your order." It stopped the damage from spreading, and the orders were still missing. This is a **mitigation**: it makes the harm smaller. The repair is a separate action.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: look for red.** Tracing tools have a filter for spans with an error. So you open incident B, filter for errors, and wait for the culprit.

<predict-q id="p-red" kind="number" answer="0" tolerance="0">

In B, customers got 200 bad answers before the fix. How many of those traces contain an error?

<div slot="reveal">

**0.** Every step did what it was told.

</div>
</predict-q>

<py-cell id="b2-red" title="The bad answers of B" uses="drill_desk">
<script type="text/x-python" data-part="starter">
rows = [row(t) for t in incident("B")]
bad = [r for r in rows if 700 <= r["minute"] < 785 and r["good"] == 0]
print(len(bad), "bad answers,", sum(r["errors"] for r in bad), "with an error,", sum(r["passages"] == 0 for r in bad), "with nothing found")

returns = [r for r in rows if r["topic"] == "returns"]
for label, group in (("before", [r for r in returns if r["minute"] < 700]), ("nothing found", [r for r in returns if r["passages"] == 0])):
    print(f"returns, {label:13}  ${1000 * average(group, 'cost'):.2f} per 1,000   {average(group, 'ms'):.0f} ms   {average(group, 'good'):.0%} good")
</script>
</py-cell>

<div slot="why">

The night job rebuilt the index without the pages about returns. The search ran, found nothing and reported success. The model wrote a fluent guess. On the dashboards these requests look *better* than usual: they cost less, because there were no passages to read.

C has the same trap. While orders failed, the average request cost $2.13 per 1,000 instead of $3.27, because the failed ones never reached the second model call. A falling bill can be an outage.

So log facts and not only errors: passages found, tokens from the cache, number of tries, versions. Each was the deciding field in one of the three incidents.

</div>
</break-it>

## In real models

The faults here are invented. Their shape is not. In this postmortem, three changes overlapped and looked like one vague problem:

<wild-card id="anthropic-three-changes-one-symptom" ask></wild-card>

"Each change affected a different slice of traffic on a different schedule": this is Step 3, with three answers at once. One overall average hides that. A split by version and by date can show it, if both are on every trace. Here "version" covers all that changed: the prompt, the settings and the code. The code bug hit only idle sessions, so log that too.

Google's troubleshooting chapter calls recent changes "a productive place to start". It also lists the trap of experiment 1: "Hunting down spurious correlations that are actually coincidences or are correlated with shared causes."

<right-now checked="2026-12-26">

The two token counts that you added up have standard names in OpenTelemetry's conventions for generative AI: `gen_ai.usage.input_tokens` and `gen_ai.usage.cache_read.input_tokens`. Names that start with `app.` in this lesson are our own.

</right-now>

## Go deeper

### Take the cost apart

"Cost went up" has only four possible reasons, because cost is a product:

$$\text{cost per minute} = \frac{\text{requests}}{\text{minute}} \times \frac{\text{calls}}{\text{request}} \times \frac{\text{tokens}}{\text{call}} \times \frac{\text{dollars}}{\text{token}}$$

Compute the four before and after, and divide. The four ratios multiply to the ratio of the cost. The largest one names the kind of fault, before you have split anything.

<py-cell id="d1-factors" title="Exercise · which factor moved?" uses="drill_desk">
<script type="text/x-python" data-part="starter">
def factors(rows, minutes):
    calls = sum(r["calls"] for r in rows)
    tokens = sum(r["read"] + r["written"] for r in rows)
    cost = sum(r["cost"] for r in rows)
    return {"requests a minute": len(rows) / minutes,
            "calls per request": ____,
            "tokens per call": ____,
            "dollars per token": ____}

rows = [row(t) for t in incident("A")]
old = factors([r for r in rows if r["minute"] < 680], 80)
new = factors([r for r in rows if r["minute"] >= 680], 160)
for name in old:
    print(f"{name:18} x {new[name] / old[name]:.2f}")
</script>
<script type="text/x-python" data-part="solution">
def factors(rows, minutes):
    calls = sum(r["calls"] for r in rows)
    tokens = sum(r["read"] + r["written"] for r in rows)
    cost = sum(r["cost"] for r in rows)
    return {"requests a minute": len(rows) / minutes,
            "calls per request": calls / len(rows),
            "tokens per call": tokens / calls,
            "dollars per token": cost / tokens}

rows = [row(t) for t in incident("A")]
old = factors([r for r in rows if r["minute"] < 680], 80)
new = factors([r for r in rows if r["minute"] >= 680], 160)
for name in old:
    print(f"{name:18} x {new[name] / old[name]:.2f}")
</script>
<script type="text/x-python" data-part="check">
_r = [{"calls": 1, "read": 90, "written": 10, "cost": 2.0}, {"calls": 3, "read": 500, "written": 100, "cost": 5.0}]
_f = factors(_r, 2)
assert _f["calls per request"] == 2, f"4 calls in 2 requests are 2 per request. Yours is {_f['calls per request']}."
assert _f["tokens per call"] == 175, f"700 tokens in 4 calls are 175 per call. Yours is {_f['tokens per call']}. Divide by calls, not by requests."
assert abs(_f["dollars per token"] - 0.01) < 1e-12, f"$7 for 700 tokens is $0.01 a token. Yours is {_f['dollars per token']}."
_p = 1
for _v in _f.values():
    _p *= _v
assert abs(_p - 3.5) < 1e-9, f"The four factors must multiply to the cost per minute, $7 / 2 = $3.50. Yours give {_p}."
</script>
<div data-hint>Go down the chain: requests, calls, tokens, cost. Each factor divides one by the one before it, so everything cancels except cost and minutes.</div>
<div data-hint><code>calls / len(rows)</code>, <code>tokens / calls</code>, <code>cost / tokens</code></div>
</py-cell>

Three factors stay at 1.00, and the price of an average token is × 2.65. Nobody raised a price. The mix of tokens changed: the 6,000 tokens of instructions came from the vendor's cache at a tenth of the price, and then they did not. A cache matches from the first token on. In our story prompt v12 begins with the time of day, so no two prompts start alike. [Prompt caching](#/l/12-production/prompt-and-semantic-caching) shows the order that keeps the cache.

| Factor that moved | Look for |
|---|---|
| Requests | A mailing, a bot, a client that retries. [Rate limits](#/l/12-production/rate-limits-and-timeouts) |
| Calls per request | An agent that loops, retries inside your code, a new checking step |
| Tokens per call | Longer history, more passages, a tool that returns a whole file, longer answers |
| Dollars per token | Cache misses, a route to a dearer model, more output in the mix |

### From symptom to first question

| Symptom | First split | Field that often decides |
|---|---|---|
| Cost up | The four factors | Cached tokens, model, calls |
| Good answers down, no errors | Topic, then what the model was given | Passages found, prompt, model version, finish reason |
| Errors up | Which span carries the error | Tool, provider, time limit |
| Slow | Which span has the most time of its own | Output tokens, waiting time, tries |

For quality, check first whether the *questions* changed. Then no version is guilty. [Quality monitoring](#/l/12-production/quality-monitoring-and-drift) splits a drop into new questions and worse answers. Our split compares each topic with its own past, so it cannot see a pure change of the mix.

### When the split misleads

- **Two fields move together.** In A, prompt v12 and chat both hold 100%, because one is defined by the other. Traffic cannot separate them. A rollback can, or a canary that gives v12 to half of the chats.
- **Small groups, many fields.** With 6 requests in a group, one bad answer moves it by 17 points. Split by 50 fields, and one will look guilty by chance. Print the counts, and trust only the test of Step 4.
- **A cause everybody has.** If the fault hits all requests alike, every split is even. Then only time separates: what changed at the start?

### Trigger, cause, and "human error"

Somebody else's service will always be slow at some time. What you own is the part that turned a slow lookup into a failed request: 3 × 3 s against a limit of 8 s, and tests that never ran with a slow order service.

There is rarely one root cause. Google's chapter speaks of "contributing root cause(s)", in the plural, and wants them found "without indicting any individual or team for bad or inappropriate behavior". "You can't 'fix' people, but you can fix systems and processes to better support people making the right choices". And where people fear blame, they hide what they know.

If your analysis ends with "an engineer forgot", ask once more: what would have caught it, whoever was on duty?

<figure class="hand-note">
<svg viewBox="0 0 490 140" role="img" aria-label="Crossed out: the engineer forgot to check the retries. Instead: nothing compares the retries with the time limit.">
  <text x="12" y="36" font-size="21">"the engineer forgot the time limit"</text>
  <path class="ink no" d="M8 31 L350 22"/>
  <path class="ink" d="M40 50 L40 76 M33 67 L40 78 L47 67"/>
  <text x="12" y="106" font-size="21">nothing compares tries × wait with the limit</text>
  <path class="ink hl" d="M10 114 Q200 122 410 113"/>
</svg>
</figure>

### Actions that get done

Google's example postmortem gives every action a type (mitigate, prevent, process or other) and an owner. Its workbook warns that actions without clear owners "are less likely to be resolved", and prefers one owner to several. These rules are simple enough for code.

<py-cell id="d2-gaps" title="Exercise · review the actions" uses="drill_desk">
<script type="text/x-python" data-part="starter">
def gaps(actions):
    """Everything that a reviewer would send back. An empty list means: ready."""
    found = []
    for a in actions:
        if ____:
            found.append(f"{a['what']}: needs exactly one owner")
        if not a.get("due"):
            found.append(f"{a['what']}: needs a date")
    kinds = {a["kind"] for a in actions}                # "prevent", "detect" or "mitigate"
    if ____:
        found.append("nothing here prevents it or shows it earlier")
    return found

draft = [
    {"what": "Try get_order once, then answer without it", "kind": "mitigate", "owners": ["assistant team lead"], "due": "2027-01-08"},
    {"what": "Be more careful with retries", "kind": "mitigate", "owners": [], "due": ""},
    {"what": "Write a runbook for a slow order service", "kind": "mitigate", "owners": ["on-call", "shop"], "due": "2027-01-15"},
]
print(*gaps(draft), sep="\n")
</script>
<script type="text/x-python" data-part="solution">
def gaps(actions):
    """Everything that a reviewer would send back. An empty list means: ready."""
    found = []
    for a in actions:
        if len(a["owners"]) != 1:
            found.append(f"{a['what']}: needs exactly one owner")
        if not a.get("due"):
            found.append(f"{a['what']}: needs a date")
    kinds = {a["kind"] for a in actions}                # "prevent", "detect" or "mitigate"
    if not kinds & {"prevent", "detect"}:
        found.append("nothing here prevents it or shows it earlier")
    return found

draft = [
    {"what": "Try get_order once, then answer without it", "kind": "mitigate", "owners": ["assistant team lead"], "due": "2027-01-08"},
    {"what": "Be more careful with retries", "kind": "mitigate", "owners": [], "due": ""},
    {"what": "Write a runbook for a slow order service", "kind": "mitigate", "owners": ["on-call", "shop"], "due": "2027-01-15"},
]
print(*gaps(draft), sep="\n")
</script>
<script type="text/x-python" data-part="check">
_ok = {"what": "Test in CI: tries x wait must fit the time limit", "kind": "prevent", "owners": ["platform lead"], "due": "2027-01-08"}
assert gaps([_ok]) == [], f"One owner, a date, and it prevents: nothing to send back. Yours says {gaps([_ok])}."
assert len(gaps([{**_ok, "owners": ["a", "b"]}])) == 1, "Two owners are a gap too: each waits for the other. Test for exactly one."
assert len(gaps([{**_ok, "owners": []}])) == 1, "An action without an owner must be reported once."
assert gaps([{**_ok, "kind": "detect"}]) == [], "An alert that shows it earlier counts. Only a list with neither prevent nor detect is a gap."
assert gaps([{**_ok, "kind": "mitigate"}]) == ["nothing here prevents it or shows it earlier"], "A list with only 'mitigate' must be reported."
assert len(gaps(draft)) == 4, f"The draft has four gaps. You found {len(gaps(draft))}."
</script>
<div data-hint><code>a["owners"]</code> is a list. Its length must be 1.</div>
<div data-hint><code>if not kinds & {"prevent", "detect"}:</code> The <code>&</code> gives what two sets share.</div>
</py-cell>

Code cannot see that "Be more careful" is empty, even with an owner and a date. An action must work when nobody is careful. For C: a test that tries × wait fits the time limit, and an alert on `get_order` errors as a share of its calls. For B: refuse to publish an index that lost a topic, and alert when searches find nothing. For A: an alert on the share of cached tokens.

### When to write one

Decide it before the incident. Google's list: visible degradation beyond a threshold, data loss, an on-call engineer who had to step in (a rollback, for example), a long time to resolve, and a monitoring failure, which usually means that a human found it. By that list B and A deserve one as much as C. Both were found by people.

For an AI service we would add two: a wrong answer that caused harm, and a cost above the daily budget. The bad answers of B also belong in the eval set: [the feedback loop](#/l/12-production/the-feedback-loop) builds that path.

### Run a drill with your team

Google calls its version the Wheel of Misfortune: an old postmortem is played again, with engineers in the roles. A small version of our own:

1. One person prepares a past incident, or a fault in a **staging** copy, and plays the systems: "You open the trace. You see this."
2. Two people are on call, and think aloud.
3. Stop when the harm has stopped, not when the cause is known.
4. Ask which question the logs could not answer. That is your list of work.

Easy faults for a staging copy: remove one topic from the index, put the time in front of the prompt, make a tool wait, cut the maximum output to 50 tokens, send a day of traffic in an hour ([load testing](#/l/12-production/load-testing)), or switch a provider off ([fallbacks](#/l/12-production/fallbacks-and-outages)).

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| Roll back first, ask later | Less harm | The state you wanted to look at is gone. Save traces and versions first |
| Many fields on each trace | More questions can be asked later | Storage, and a risk of [personal data](#/l/12-production/guardrails-and-personal-data) |
| A low bar for postmortems | Small warnings are read | Hours, and people stop reading. A half-page form helps |

### Common bugs in a diagnosis

| What goes wrong | How it looks | Repair |
|---|---|---|
| The time noticed is taken as the start | The guilty change is "too old" | Find the start from the signal |
| The largest group is blamed | "Orders cost most": they always did | Compare each group with its own past |
| It went away by itself | "Resolved", until it returns | Keep it open until a cause is tested |

### Harder exercises

1. In C, do nothing, and look at the errors from 13:30 to 14:00. What would the team conclude if the fix went live at 13:28?
2. Write an alert that would have caught B within 20 minutes, from `passages` alone. How often does it fire in A and C?

### Interview questions

**The model bill tripled overnight. Walk me through it.**
Take the cost apart: requests, calls per request, tokens per call, dollars per token. Find when it started. Split the factor that moved by version, feature and customer. Open one expensive trace beside a usual one. Undo the suspect and see if the cost returns. If there is a budget limit, it goes on first.

**Users complain about quality and there are no errors. Where do you start?**
With affected examples, and what the model was given in each: passages, tool results, prompt and model version, finish reason. Compare with good answers on the same topic. Check whether the questions changed.

**What makes a postmortem good?**
Numbers for the impact, the true start, trigger apart from causes, no blame, and a few actions with one owner and a date, of which at least one works when nobody pays attention.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="nothing: it has 70% of the traffic">

A new version holds 70% of the extra errors and serves 70% of the traffic. What does that say, and what would a guilty version look like?

<div slot="answer">

It fails as often as the rest, so it says nothing against it. A guilty version holds nearly all of the change, and the requests without it hold almost none.

</div>
</recall-q>
<recall-q id="r2">

Why did none of the 200 bad answers in incident B contain an error, and which field gave it away?

<div slot="answer">

The search ran and correctly returned nothing, because the index had lost the pages about returns. The model then guessed. The field was the number of passages found: 0.

</div>
</recall-q>
<recall-q id="r3">

In incident C, what was the trigger and what was the cause you own?

<div slot="answer">

The trigger was the stock count at 12:00, which made the order service hang. The cause was yesterday's build: 3 tries of 3 seconds make 9, and a request is given up after 8.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="google-sre-postmortem-culture,google-sre-troubleshooting,google-sre-example-postmortem,google-sre-workbook-postmortems,anthropic-claude-code-quality-postmortem"></res-list>
