---
id: 12-production/quality-monitoring-and-drift
title: Observe 2: quality monitoring and drift
build: A dashboard with two signals for every day: a pass rate from 100 judged answers, with its range, and one number for how far the questions have moved. Together they say whether you broke something or the world changed.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics"]
widget: quality-monitoring-and-drift
sources:
  - Evidently, Data drift | https://docs.evidentlyai.com/metrics/explainer_drift.md | opened 2026-12-26
  - Evidently, Customize data drift | https://docs.evidentlyai.com/metrics/customize_data_drift.md | opened 2026-12-26
  - DataTalksClub, MLOps Zoomcamp, Module 5: Model Monitoring | https://github.com/DataTalksClub/mlops-zoomcamp/tree/main/05-monitoring | opened 2026-12-26
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | 2026-09-18, last modified 2026-11-28
  - Anthropic, Demystifying evals for AI agents | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents | 2026-01-09
---

A normal service that breaks returns errors. An AI service that gets worse returns fluent answers with status 200. Your error rate stays flat, and customers find out before you do.

So quality needs its own monitor. You will build two small ones. The first judges a few answers every day. The second watches the questions, and needs no judge at all. Neither is enough alone. Read together, they tell you where to look.

### What runs on this page

Everything is a **simulation**: a support assistant of a garden tool shop, 1,000 requests a day for 28 days, in five topics: orders, delivery, returns, advice and invoices. The traffic, the pass rates and the events are invented, and no model runs. The judge is a stand-in that is always right, so every wobble you see comes from sampling. A real judge makes mistakes, and [Does the judge agree?](#/l/11-evals/does-the-judge-agree) shows how to correct for them.

## Predict

A smaller shop has three topics. Nobody has changed the prompt, the model or the documents. A mailing goes out, and the questions change.

| Topic | Good answers | Share of questions before | Share after |
|---|---|---|---|
| Orders | 95% | 60% | 40% |
| Delivery | 90% | 30% | 20% |
| Invoices | 60% | 10% | 40% |

<predict-q id="p-mix" kind="number" answer="80" tolerance="1">

Before, 90% of all answers were good. How many percent are good after the mailing?

<div slot="reveal">

**80%.** 0.40 × 95 + 0.20 × 90 + 0.40 × 60 = 38 + 18 + 24 = 80.

You lost 10 points, and no topic got worse. A rollback would do nothing. The score alone cannot tell you this. The questions can.

</div>
</predict-q>

## Play

Below are four months, A to D. In three of them something happens on day 15. The upper chart is the judged sample. The lower one shows how far the topics have moved from the first week.

1. Go through **A to D**. Write down what you think happened in each, then press **What really happened?**
2. B and D have almost the same score. Which chart tells them apart?
3. In month D, judge **25** a day, then **400**. What happens to the ranges, and to the number of flagged days?

<drift-desk id="desk"></drift-desk>

The player takes the day you selected and builds its two signals step by step. Month A, day 18, is a good one to follow.

<flow-player flow="one-day-watched" input-from="#desk" title="One day, from 1,000 requests to one next step"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Two monitors. The questions going in are watched for drift, on all requests, without a judge. The answers coming out are watched for quality, on a sample, with a judge.">
  <text x="12" y="34" font-size="20">questions in</text>
  <path class="ink" d="M128 28 L160 28 M151 21 L162 28 L151 35"/>
  <text x="172" y="34" font-size="20">moved?</text>
  <text x="30" y="60" font-size="16" class="soft">all of them. no judge</text>
  <path class="ink" d="M60 74 L60 112 M52 102 L60 114 L68 102"/>
  <text x="80" y="100" font-size="16" class="soft">your assistant</text>
  <text x="12" y="144" font-size="20">answers out</text>
  <path class="ink" d="M128 138 L160 138 M151 131 L162 138 L151 145"/>
  <text x="172" y="144" font-size="20">good?</text>
  <text x="30" y="170" font-size="16" class="soft">a sample. judged</text>
  <path class="ink hl" d="M12 194 Q130 202 262 193"/>
  <text x="12" y="224" font-size="18">read them together</text>
</svg>
</figure>

**Signal one: a daily judged sample.** You cannot check every answer. Pick some at random, have them judged, and get a pass rate. A small sample is noisy, so the rate comes with a range: the true rates that fit what you saw. The [[Wilson interval|wilson-interval]] from [Sample size and confidence](#/l/11-evals/sample-size-and-confidence) gives it. With 82 good of 100, it runs from 73% to 88%.

**Signal two: input drift.** [[Input drift|input-drift]] means that the questions have changed compared with an earlier period, the [[reference window|reference-window]]. Here that is the first week. You need a tag on every request, such as its topic. Then you compare shares. No judge is needed, so you can use every request, today.

To turn "the shares have moved" into one number, take each topic and multiply two things: how much its share changed, and the logarithm of how many times it changed. Then add up. In month B, invoices go from 8% to 36%:

(0.36 − 0.08) × ln(0.36 ÷ 0.08) = 0.28 × 1.50 = 0.42

`ln` is the natural logarithm. It is 0 when nothing changed, positive when the share grew and negative when it shrank. A shrinking topic gives negative × negative, so every topic adds something positive. The sum is the [[population stability index|population-stability-index]], or PSI. Equal shares give 0.

<predict-q id="p-broken" kind="choice">

The returns policy changes, and the assistant still quotes the old one. The questions stay the same. What do the two signals show?

- Quality low, drift high
- <span data-correct>Quality low, drift near zero</span>
- Quality holds, drift high
- Both stay quiet

<div slot="reveal">

**Quality low, drift near zero.** Drift only looks at the questions, and they did not change. A drift monitor can never tell you that your answers are wrong.

</div>
</predict-q>

So there are four cases, and each has its own next step.

| | Questions as before | Questions moved |
|---|---|---|
| **Quality holds** | Nothing to do | New traffic, and it copes. Read some, then update the reference |
| **Quality low** | Something on our side: prompt, model, documents | Compare topic by topic: weak on the new traffic, or broken? |

You know this from capacity work: latency rises because of a bad deploy, or because traffic changed. You look at both graphs before you roll back. The comparison stops at one point. Latency is measured on every request, for nothing. Quality is an estimate from a few, and each one costs a judge call.

## Code along

Four cells. Already loaded: `day_rows(story, day)` gives a day's requests in order of arrival, `judge(row)` returns 1 or 0, and `wilson(passed, n)` returns the range. The stories `calm`, `hard`, `easy` and `broken` are the months A to D.

### Step 1: pick the sample

Two demands. Every request has the same chance. And if the job crashes and runs again, it must pick the same requests, or you pay for the judge twice. A hash gives both: turn each id into a number that looks random and never changes, and take the smallest.

<py-cell id="s1-pick" title="Step 1 · a sample you can draw again" uses="quality_watch">
<script type="text/x-python" data-part="starter">
def pick(rows, n, salt="daily-judge"):
    def place(row):
        return stable_number(salt + ____)      # what makes this request different from the others?
    return ____                                # the n rows with the smallest place

today = day_rows("calm", 9)
print("arrived first:", [r["id"] for r in today[:3]])
print("picked:       ", [r["id"] for r in pick(today, 3)])
print("again:        ", [r["id"] for r in pick(today[::-1], 3)])
</script>
<script type="text/x-python" data-part="solution">
def pick(rows, n, salt="daily-judge"):
    def place(row):
        return stable_number(salt + row["id"])  # what makes this request different from the others?
    return sorted(rows, key=place)[:n]          # the n rows with the smallest place

today = day_rows("calm", 9)
print("arrived first:", [r["id"] for r in today[:3]])
print("picked:       ", [r["id"] for r in pick(today, 3)])
print("again:        ", [r["id"] for r in pick(today[::-1], 3)])
</script>
<script type="text/x-python" data-part="check">
_day = day_rows("calm", 9)
_got = pick(_day, 100)
assert isinstance(_got, list) and len(_got) == 100, f"pick(rows, 100) must return a list of 100 rows. Yours returned {len(_got) if hasattr(_got, '__len__') else _got!r}. Sort all rows by place, then cut: sorted(rows, key=place)[:n]."
assert _got != _day[:100], "These are the first 100 of the morning. Either the rows were not sorted by place, or place gives every row the same number. Use row['id']."
assert [r["id"] for r in pick(_day[::-1], 100)] == [r["id"] for r in _got], "The same requests in another order gave another sample. Sort by place, which depends on the id only. Topics repeat, so they cannot decide the order."
assert sum(1 for r in _got if int(r["id"][-4:]) >= 300) > 50, "Nearly all of your sample arrived early in the day. Sort by place(row), not by the id itself."
</script>
<div data-hint>The id is the only thing that no other request has: <code>row["id"]</code>.</div>
<div data-hint><code>sorted(rows, key=place)[:n]</code> sorts by the hash and keeps the first <code>n</code>.</div>
</py-cell>

The salt keeps this sample apart from other jobs that hash the same ids.

### Step 2: score with a range

One low day is not news. Flag a day only when the **whole** range is under the target. The target here is the pass rate of the first week, when every answer was judged once.

<py-cell id="s2-score" title="Step 2 · a flag that respects luck" uses="quality_watch">
<script type="text/x-python" data-part="starter">
def score(rows, target):
    passed = sum(judge(row) for row in rows)
    low, high = wilson(passed, len(rows))
    return {"rate": ____, "low": low, "high": high,
            "low_quality": ____}               # is the whole range under the target?

_, target = baseline("broken")
print(f"target {target:.1%}")
for day in range(13, 19):
    s = score(pick(day_rows("broken", day), 100), target)
    print(f"day {day}: {s['rate']:.0%}  range {s['low']:.0%} to {s['high']:.0%}  {'LOW' if s['low_quality'] else ''}")
</script>
<script type="text/x-python" data-part="solution">
def score(rows, target):
    passed = sum(judge(row) for row in rows)
    low, high = wilson(passed, len(rows))
    return {"rate": passed / len(rows), "low": low, "high": high,
            "low_quality": high < target}      # is the whole range under the target?

_, target = baseline("broken")
print(f"target {target:.1%}")
for day in range(13, 19):
    s = score(pick(day_rows("broken", day), 100), target)
    print(f"day {day}: {s['rate']:.0%}  range {s['low']:.0%} to {s['high']:.0%}  {'LOW' if s['low_quality'] else ''}")
</script>
<script type="text/x-python" data-part="check">
def _day(good, n): return [{"good": i < good} for i in range(n)]
_s = score(_day(86, 100), 0.90)
assert abs(_s["rate"] - 0.86) < 1e-9, f"86 of 100 passed, so the rate is 0.86. Yours is {_s['rate']}. Divide passed by the number of rows."
assert not _s["low_quality"], "86 of 100 with a target of 90% was flagged. Its range goes up to 91%, so a true rate of 90% still fits. The upper end, high, must be under the target."
assert score(_day(77, 100), 0.90)["low_quality"], "77 of 100 has a range of 68% to 84%. All of it is under 90%, so low_quality must be True: high < target."
assert not score(_day(99, 100), 0.90)["low_quality"], "99 of 100 is far above the target and was flagged. The test is the wrong way round."
assert not score(_day(20, 25), 0.90)["low_quality"], "20 of 25 is only 80%, but with so few answers the range reaches 91%, so a true rate of 90% still fits. Compare the upper end of the range with the target, not the rate."
</script>
<div data-hint><code>low</code> and <code>high</code> are the ends of the range. If even <code>high</code> is under the target, no true rate that fits is good enough.</div>
<div data-hint><code>"rate": passed / len(rows)</code> and <code>"low_quality": high &lt; target</code>.</div>
</py-cell>

The policy changed on day 15, and that day scores 86%. It is not flagged, because its range still reaches the target. Day 16 is. With 100 answers a day, this fault took one day to show.

### Step 3: measure the drift

Now the questions. `before` and `now` are counts per topic. A share of 0 would break the logarithm, so shares below `floor` are lifted to it.

<py-cell id="s3-psi" title="Step 3 · how far have the topics moved?" uses="quality_watch">
<script type="text/x-python" data-part="starter">
import math

def psi(before, now, floor=0.001):
    total = 0.0
    for name in before.keys() | now.keys():               # topics seen in either period
        p = max(before.get(name, 0) / sum(before.values()), floor)
        q = max(____, floor)                              # the same, for now
        total += ____                                     # change in share, times ln of how many times
    return total

print("by hand:", round(psi({"a": 50, "b": 50}, {"a": 80, "b": 20}), 3))
for story in ("calm", "hard", "broken"):
    first_week, _ = baseline(story)
    print(f"{story:7}", round(psi(first_week, count_topics(day_rows(story, 16))), 3))
</script>
<script type="text/x-python" data-part="solution">
import math

def psi(before, now, floor=0.001):
    total = 0.0
    for name in before.keys() | now.keys():               # topics seen in either period
        p = max(before.get(name, 0) / sum(before.values()), floor)
        q = max(now.get(name, 0) / sum(now.values()), floor)
        total += (q - p) * math.log(q / p)                # change in share, times ln of how many times
    return total

print("by hand:", round(psi({"a": 50, "b": 50}, {"a": 80, "b": 20}), 3))
for story in ("calm", "hard", "broken"):
    first_week, _ = baseline(story)
    print(f"{story:7}", round(psi(first_week, count_topics(day_rows(story, 16))), 3))
</script>
<script type="text/x-python" data-part="check">
assert abs(psi({"a": 5, "b": 5}, {"a": 500, "b": 500})) < 1e-9, f"Both periods have shares of one half, so nothing moved and the answer is 0. Yours is {psi({'a': 5, 'b': 5}, {'a': 500, 'b': 500}):.3f}. Divide now's count by the total of now."
_x = psi({"a": 50, "b": 50}, {"a": 80, "b": 20})
assert _x > 0, f"PSI can never be negative, and yours is {_x:.3f}. Use the same order in both factors: (q - p) and math.log(q / p)."
assert abs(_x - 0.4159) < 0.001, f"From 50/50 to 80/20: 0.3 × ln(1.6) + (−0.3) × ln(0.4) = 0.141 + 0.275 = 0.416. Yours is {_x:.3f}. The logarithm is of the ratio q / p, and math.log is the natural one."
assert abs(psi({"a": 50, "b": 50}, {"a": 50, "b": 40, "c": 10}) - 0.4782) < 0.001, "A topic that is new today must count. now.get(name, 0) gives 0 for a missing topic, and the floor stands in for it."
</script>
<div data-hint>Copy the line for <code>p</code> and read from <code>now</code> instead of <code>before</code>.</div>
<div data-hint><code>total += (q - p) * math.log(q / p)</code></div>
</py-cell>

The calm month gives 0.002, month D 0.003 and month B 0.534. A common limit is 0.1. It is a habit, not a law, and Go deeper shows when it fails.

### Step 4: one line per day

Put both signals side by side, and turn the table from The idea into code.

<py-cell id="s4-board" title="Step 4 · the dashboard" uses="quality_watch" needs="s1-pick,s2-score,s3-psi">
<script type="text/x-python" data-part="starter">
def advice(low_quality, drifted):
    if ____:
        return "same questions, worse answers: what changed on our side?"
    if ____:
        return "new traffic, answers hold: read some, update the baseline"
    if ____:
        return "compare topics: new traffic, or something broke?"
    return ""

for story in ("hard", "easy", "broken"):
    first_week, target = baseline(story)
    print(story)
    for day in range(14, 18):
        rows = day_rows(story, day)
        s = score(pick(rows, 100), target)
        moved = psi(first_week, count_topics(rows))
        print(f"  day {day}  {s['rate']:4.0%} ({s['low']:.0%} to {s['high']:.0%})  drift {moved:.3f}  {advice(s['low_quality'], moved > 0.1)}")
</script>
<script type="text/x-python" data-part="solution">
def advice(low_quality, drifted):
    if low_quality and not drifted:
        return "same questions, worse answers: what changed on our side?"
    if drifted and not low_quality:
        return "new traffic, answers hold: read some, update the baseline"
    if low_quality and drifted:
        return "compare topics: new traffic, or something broke?"
    return ""

for story in ("hard", "easy", "broken"):
    first_week, target = baseline(story)
    print(story)
    for day in range(14, 18):
        rows = day_rows(story, day)
        s = score(pick(rows, 100), target)
        moved = psi(first_week, count_topics(rows))
        print(f"  day {day}  {s['rate']:4.0%} ({s['low']:.0%} to {s['high']:.0%})  drift {moved:.3f}  {advice(s['low_quality'], moved > 0.1)}")
</script>
<script type="text/x-python" data-part="check">
assert advice(False, False) == "", "A day with good answers and the usual questions needs no advice: return the empty text."
assert advice(True, False).startswith("same questions"), f"Quality low and no drift means the questions are the same: something changed on our side. Yours says {advice(True, False)!r}."
assert advice(False, True).startswith("new traffic"), f"Drift alone means new traffic that the assistant copes with. Yours says {advice(False, True)!r}."
assert advice(True, True).startswith("compare topics"), f"With both signals on, yours says {advice(True, True)!r}. The first two tests must exclude the other signal: low_quality and not drifted."
</script>
<div data-hint>The first case is <code>low_quality and not drifted</code>. Without the second half it also catches the days on which both are on.</div>
<div data-hint>The other two are <code>drifted and not low_quality</code>, and <code>low_quality and drifted</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 470 150" role="img" aria-label="Month B and month D have the same score, 79 percent. In B the drift is 0.5: the questions changed. In D it is 0.003: our answers changed.">
  <text x="12" y="34" font-size="20">month B: 79% good, drift 0.5</text>
  <path class="ink" d="M282 28 L312 28 M303 21 L314 28 L303 35"/>
  <text x="324" y="34" font-size="20">the questions</text>
  <text x="12" y="76" font-size="20">month D: 79% good, drift 0.003</text>
  <path class="ink" d="M300 70 L330 70 M321 63 L332 70 L321 77"/>
  <text x="342" y="76" font-size="20">our answers</text>
  <path class="ink hl" d="M88 84 Q120 90 158 84"/>
  <text x="12" y="120" font-size="18" class="soft">same score, two causes. a rollback helps only in one.</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: judge the first 100.** The nightly job is slow, so somebody takes the first 100 answers of each day instead. It is less code. In this shop the mornings are mostly questions about orders.

<predict-q id="p-first" kind="number" answer="0" tolerance="0">

Month D, answers about returns are broken from day 15. With the hash sample, 13 of the 14 days are flagged. How many are flagged with the first 100?

<div slot="reveal">

**None.** Run the cell to see how healthy it looks.

</div>
</predict-q>

<py-cell id="b1-first" title="Two samples of the same days" uses="quality_watch">
<script type="text/x-python" data-part="starter">
_, target = baseline("broken")
days = range(15, 29)
for name, sampler in {"by hash": lambda rows: pick(rows, 100), "first 100": lambda rows: rows[:100]}.items():
    scores = [score(sampler(day_rows("broken", d)), target) for d in days]
    print(f"{name:10} flagged {sum(s['low_quality'] for s in scores):2} of 14 days, average {sum(s['rate'] for s in scores) / 14:.1%}")
truth = sum(judge(r) for d in days for r in day_rows("broken", d)) / 14000
print(f"all 14,000 answers: {truth:.1%} good. target {target:.1%}")
</script>
</py-cell>

<div slot="why">

The first 100 scored 90.2%, right on the target, for two weeks in which 79.2% was the truth. In the morning only about 5 in 100 questions are about returns, so the broken topic was almost absent.

The sample was not too small. It was taken from the wrong place, and more mornings do not repair that. Its narrow range made it look trustworthy.

The same happens with "the first page of the log", "requests that finished within 2 seconds" or "users who left a rating". Ask of every sample: **who can never be in it?**

</div>
</break-it>

<break-it id="b2">

**Experiment 2: compare with yesterday.** A fixed first week feels old. So the reference becomes the day before. In this month, invoice questions grow by one in 100 every day, from 8% to 29%.

<predict-q id="p-slow" kind="choice">

Against the first week, drift passes 0.1 on day 17. When does it pass 0.1 against yesterday?

- Around day 9
- Around day 17
- Around day 28
- <span data-correct>Never</span>

<div slot="reveal">

**Never.** Every single day looks like the one before.

</div>
</predict-q>

<py-cell id="b2-slow" title="Two references, one slow change" uses="quality_watch">
<script type="text/x-python" data-part="starter">
first_week, _ = baseline("slow")
print("day   against the first week   against yesterday")
for day in (9, 13, 17, 21, 25, 28):
    now, yesterday = count_topics(day_rows("slow", day)), count_topics(day_rows("slow", day - 1))
    print(f"{day:3}   {psi(first_week, now):22.3f}   {psi(yesterday, now):17.3f}")
</script>
</py-cell>

<div slot="why">

Against yesterday, the highest value of the month is 0.021. Against the first week it reaches 0.392. A reference that moves along with the change hides it, like an alert whose limit is "10% above yesterday".

A fixed reference has the opposite fault: after a real, accepted change it warns forever. So move it **on purpose**: a person looks, decides that this is the new normal, and records the date and the reason.

</div>
</break-it>

## In real models

The two signals have the same roles in real systems. Husain and Shankar's guide on evals describes the first: "you can sample live traces and run evaluators against them asynchronously". It also says to "track confidence intervals for production metrics" and to investigate when the bound crosses your threshold. They name the lower bound, which fits a number that counts failures. Ours counts good answers, so we watch the upper one.

Anthropic's guide on agent evals gives production monitoring the job "to detect distribution drift and unanticipated real-world failures". It lists the weak points too: it is reactive, its signals "can be noisy", and it "lacks ground truth for grading".

The open MLOps Zoomcamp course wires it with common parts. The metrics are calculated with Evidently, an open library, stored in PostgreSQL and shown in Grafana. Its introduction separates "service health, model performance, data quality, and drift indicators". Our four cells are the calculation step of that chain.

<right-now checked="2026-12-26">

Evidently's documented defaults for a column of categories, such as our topics:

- With 1,000 or fewer rows in the reference: a statistical test (chi-squared). It reports drift when the p-value is 0.05 or less, which means that luck alone would rarely give a gap this large.
- With more than 1,000: a distance (Jensen–Shannon, a relative of PSI) with a limit of 0.1.
- PSI can be chosen by name. Its default limit is also 0.1.

</right-now>

A judged sample also has a famous blind spot: a fault that touches few requests. This company had evals and could not see it.

<wild-card id="anthropic-three-bugs-quality" ask></wild-card>

With 100 answers a day, a fault in 1 answer of 100 is far inside the range. What finds it is a larger sample, a split by server or version in the [traces](#/l/12-production/traces), or a customer. That last source is the next lesson of this path, [the feedback loop](#/l/12-production/the-feedback-loop).

## Go deeper

### Where did the drop come from?

When both signals are on, you must know how much of the drop is new traffic and how much is worse answers. Split it. For each topic you have an old share and rate, and a new share and rate.

- **From the mix**: (new share − old share) × old rate. The questions moved, and the answers stayed as they were.
- **From the answers**: new share × (new rate − old rate). Today's questions, and the change in how well they are answered.

Add the two for all topics and you get exactly the change of the score: the old-rate terms cancel, and new share × new rate − old share × old rate remains.

<py-cell id="d1-split" title="Exercise · mix or answers?" uses="quality_watch">
<script type="text/x-python" data-part="starter">
def by_topic(rows):
    """topic -> (share of the rows, pass rate)"""
    out = {}
    for topic in TOPICS:
        marks = [judge(r) for r in rows if r["topic"] == topic]
        out[topic] = (len(marks) / len(rows), sum(marks) / len(marks))
    return out

def explain(then, now):
    mix = answers = 0.0
    for topic in then:
        old_share, old_rate = then[topic]
        new_share, new_rate = now[topic]
        mix += ____
        answers += ____
    return mix, answers

for story in ("hard", "broken"):
    then = by_topic([r for d in range(1, 8) for r in day_rows(story, d)])
    now = by_topic([r for d in range(15, 29) for r in pick(day_rows(story, d), 100)])
    mix, answers = explain(then, now)
    print(f"{story:7} mix {100 * mix:+.1f} points, answers {100 * answers:+.1f} points")
</script>
<script type="text/x-python" data-part="solution">
def by_topic(rows):
    """topic -> (share of the rows, pass rate)"""
    out = {}
    for topic in TOPICS:
        marks = [judge(r) for r in rows if r["topic"] == topic]
        out[topic] = (len(marks) / len(rows), sum(marks) / len(marks))
    return out

def explain(then, now):
    mix = answers = 0.0
    for topic in then:
        old_share, old_rate = then[topic]
        new_share, new_rate = now[topic]
        mix += (new_share - old_share) * old_rate
        answers += new_share * (new_rate - old_rate)
    return mix, answers

for story in ("hard", "broken"):
    then = by_topic([r for d in range(1, 8) for r in day_rows(story, d)])
    now = by_topic([r for d in range(15, 29) for r in pick(day_rows(story, d), 100)])
    mix, answers = explain(then, now)
    print(f"{story:7} mix {100 * mix:+.1f} points, answers {100 * answers:+.1f} points")
</script>
<script type="text/x-python" data-part="check">
_t, _n = {"a": (0.6, 0.95), "b": (0.3, 0.90), "c": (0.1, 0.60)}, {"a": (0.4, 0.95), "b": (0.2, 0.90), "c": (0.4, 0.60)}
_m, _a = explain(_t, _n)
assert abs(_a) < 1e-9, f"In the Predict example no topic got worse, so answers must be 0. Yours is {_a:.3f}. Use new_rate - old_rate."
assert abs(_m + 0.10) < 1e-9, f"In the Predict example the mix costs 10 points: -0.10. Yours is {_m:.3f}. It is (new_share - old_share) * old_rate."
_m, _a = explain({"a": (0.5, 0.9), "b": (0.5, 0.5)}, {"a": (0.2, 0.8), "b": (0.8, 0.6)})
assert abs(_m + _a - (0.64 - 0.70)) < 1e-9, f"The two parts must add up to the whole change, 64% - 70% = -6 points. Yours add up to {100 * (_m + _a):.1f}. If the mix uses the OLD rate, the answers must use the NEW share."
assert abs(_m + 0.12) < 1e-9, "The parts add up, but the mix must be valued at the OLD rate and the answers at the NEW share."
</script>
<div data-hint>The mix part asks: what if only the shares had changed? So it uses the old rate.</div>
<div data-hint><code>mix += (new_share - old_share) * old_rate</code> and <code>answers += new_share * (new_rate - old_rate)</code></div>
</py-cell>

Month D: −11.4 points from the answers, and the mix is close to zero. Month B: −9.2 from the mix and −2.1 from the answers. In month B no answer rate changed, so those 2.1 points are sampling noise. The split is an estimate too. Two weeks of samples went into it. On one day's 100 answers, a topic with 8% of the traffic has about 8 verdicts, and the split would mostly show luck.

### The limit of 0.1 and small traffic

PSI is never negative, so luck does not cancel out: it always adds. How much does it add on a quiet day? Draw days from the usual shares, with no change at all, and count how often they pass 0.1.

<py-cell id="d2-noise" title="Exercise · drift that is only luck" uses="quality_watch">
<script type="text/x-python" data-part="starter">
import random

usual, _ = baseline("calm")
dice = random.Random(1)

def quiet_day(n):
    """Topic counts of n requests drawn from the usual shares. Nothing has changed."""
    topics = dice.choices(list(usual), weights=____, k=n)
    return {t: topics.count(t) for t in usual}

def false_alarms(n, limit=0.1, days=300):
    """On how many of these quiet days is the drift over the limit?"""
    return ____

for n in (30, 50, 100, 200, 1000):
    print(f"{n:5} requests a day: over 0.1 on {false_alarms(n):3} of 300 quiet days")
</script>
<script type="text/x-python" data-part="solution">
import random

usual, _ = baseline("calm")
dice = random.Random(1)

def quiet_day(n):
    """Topic counts of n requests drawn from the usual shares. Nothing has changed."""
    topics = dice.choices(list(usual), weights=list(usual.values()), k=n)
    return {t: topics.count(t) for t in usual}

def false_alarms(n, limit=0.1, days=300):
    """On how many of these quiet days is the drift over the limit?"""
    return sum(psi(usual, quiet_day(n)) > limit for _ in range(days))

for n in (30, 50, 100, 200, 1000):
    print(f"{n:5} requests a day: over 0.1 on {false_alarms(n):3} of 300 quiet days")
</script>
<script type="text/x-python" data-part="check">
_big = quiet_day(20000)
assert abs(_big["orders"] / 20000 - 0.405) < 0.03, f"A quiet day must follow the usual shares: about 40% orders. Yours has {_big['orders'] / 20000:.0%}. Pass the usual counts as weights: list(usual.values())."
_many, _few = false_alarms(30), false_alarms(1000)
assert not isinstance(_many, float) or _many == int(_many), "Return a count of days, not a share or an average."
assert _few == 0, f"With 1,000 requests a quiet day stays near 0.004, so none should pass 0.1. Yours counted {_few}. Compare psi(usual, quiet_day(n)) with the limit."
assert 150 < _many < 235, f"With 30 requests about two thirds of the quiet days pass 0.1. Yours counted {_many} of 300. Draw a NEW quiet day for each of the {300} days."
assert false_alarms(30, limit=5) == 0, "Use the limit that is passed in, not a fixed 0.1."
</script>
<div data-hint><code>usual</code> holds the counts of the first week. They work as weights: <code>list(usual.values())</code>.</div>
<div data-hint><code>sum(psi(usual, quiet_day(n)) > limit for _ in range(days))</code> counts the days that pass.</div>
</py-cell>

With 30 requests a day, 191 of 300 quiet days pass the limit. With 50 it is 121, with 100 it is 15, and with 200 or more none. The average on a quiet day is close to (number of topics − 1) × (1 ÷ n + 1 ÷ m), where n and m are the requests today and in the reference. For n = 100 the formula gives 0.041 and the script measures 0.043. For very small days it is too low.

So for a service with little traffic, compare weeks instead of days, use fewer groups, or set the limit from a simulation like this one. Then you know your false alarms.

### What to put under the drift monitor

Topics are one choice. Good candidates are things you already log: language, customer plan, app version, input length, number of turns, tool used, and the share of searches that found nothing. A number such as length is cut into ranges first, for example at the tenths of the reference week, and then compared like topics.

Three warnings.

- **Drift inside a topic is invisible.** If returns questions change from "how long" to "this broke and hurt me", the topic share stays the same. The judged sample shows such a change only if the answers get worse. Evidently's method for raw text trains a small classifier to tell old texts from new ones. If it succeeds, something has changed, and the words it uses hint at what.
- **An "other" group must exist.** A new kind of question gets pressed into an old topic if the tagger has no way out. A growing "other" is often the first sign.
- **The tagger can drift.** If a model assigns the topics, a new version of it moves the shares while the questions stay the same.

### Who watches the judge?

If quality falls, the judge may have changed. Keep a small **control set**: say 50 stored answers with known verdicts, judged again every night. Same answers, so the score must stay the same. If it moves, distrust that day's number. Pin the judge's model and prompt as you [version your own](#/l/12-production/versioning-prompts-and-models), and mark every change of them on the graph.

A judge that fails 5 of 100 good answers moves the level of the line as well. For a trend this matters less, as long as the error stays the same. For a promise to a customer, use the corrected rate.

<figure class="hand-note">
<svg viewBox="0 0 470 170" role="img" aria-label="Three lines on one graph: the judged sample falls, the control set stays flat, so the answers changed. If the control set falls too, the judge changed.">
  <path class="ink" d="M20 20 L20 130 L250 130"/>
  <path class="ink hl" d="M24 46 Q90 50 130 48 Q170 84 244 90"/>
  <path class="ink" d="M24 30 Q130 26 244 31"/>
  <text x="258" y="36" font-size="18">control set, flat</text>
  <text x="258" y="94" font-size="18">daily sample, falls</text>
  <text x="258" y="126" font-size="17" class="soft">→ the answers changed</text>
  <text x="20" y="158" font-size="17" class="soft">both fall → look at the judge first</text>
</svg>
</figure>

### What belongs on the dashboard

1. The judged pass rate with its range, the target, and the number judged. A day with nothing judged is a gap, not 0% and not 100%.
2. The drift number, and under it the shares per topic. The single number tells you that something moved. The shares tell you what.
3. Cheap counts on every answer: empty, cut off, refused, not parsed, nothing found.
4. The control set.
5. Vertical lines for every release, prompt change, document update and mailing.
6. A link from each day to its judged [traces](#/l/12-production/traces). A red square that you cannot open is not useful.

Drift should almost never page anybody: it is a question, not an outage. Which quality signal may do so is the subject of [Alerts worth waking up for](#/l/12-production/alerts-worth-waking-for). A judged sample also means that a model reads customer messages, so [remove personal data](#/l/12-production/guardrails-and-personal-data) first.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| Judge more per day | A narrower range. 25 → 100 → 400 halves it each time | Four times the judge calls for half the width |
| Demand two flagged days in a row | In our month A, the false alarm of day 18 is gone | One day later: day 16 instead of 15 in month B, 17 instead of 16 in month D |
| Take a fixed number from each topic | Verdicts for rare topics | You must weight by the real shares to get the overall rate |
| Fixed reference | Slow changes show | It warns until somebody moves it |
| Weekly instead of daily | Less noise | A fault can live for days |

Look at that false alarm once more. On day 18 of the calm month the sample had 82 good of 100. All 1,000 answers of the day had 878, which is an ordinary day. A 95% range misses sometimes, and with one look per day you will meet it. A flag is a reason to look, not a reason to roll back.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Score is fine, customers complain | The sample leaves a group out | Compare topic shares in the sample with those of all requests |
| Score jumps on a day without a release | A new judge version, or new traffic | Control set, then drift |
| Drift alarm every weekend | Weekdays used as the reference for Sundays | Compare with the same weekday |
| Drift alarm every day | Too few requests, or an accepted change never moved into the reference | Simulate quiet days; read the date of the reference |
| Pass rate is 100% at night | Nothing was judged, and 0 failures was drawn as a pass | Plot the count beside the rate |
| PSI is infinite, or the job crashes | A topic with share 0 | Use a floor, and say which |
| Rerun gives another number | A random sample without a fixed rule | Pick by hash of the id |

### Harder exercises

1. Take 20 answers from each topic per day instead of 100 from all. Compute the overall rate with the real shares as weights. Compare with the plain sample for month D: is the overall range narrower, and how soon does the returns topic show the fault?
2. Write the "two days in a row" rule and check the days in the trade-off table.
3. Add a sixth topic, "other", that starts at 0% and gets 3% from day 15. What does PSI say with a floor of 0.001, and with 0.01? Which floor would you defend?
4. Make the judge wrong: it fails 5 of 100 good answers and passes 20 of 100 bad ones. What happens to the target, and to the day of the first flag?

### Interview questions

**Your quality score fell from 90 to 80 overnight. What do you do first?**
Check that the number is real: how many were judged, what is the range, did the judge or its control set move? Then look at the inputs. If the topics moved, split the change into mix and answers. If they did not, list what changed on our side: prompt, model, documents, tools. Roll back only when the cause is a release.

**Can you detect a quality problem without judging any answers?**
Partly. Drift says that the questions changed, which is a risk and not a fault. Counts of empty, refused or cut-off answers catch crude faults. A wrong answer to a familiar question shows in none of them.

**How do you choose the size of the daily sample?**
From the smallest drop you must see and how soon. With 100 answers near 80%, the range is about 16 points wide. Four times as many halves it. Then multiply by the price of one judge call.

**Why not alert on PSI above 0.1?**
The limit ignores the amount of traffic: with 50 requests and five topics, luck alone passes it often. And drift is not harm. It should open a ticket and a look at the topic shares.

**What do you use as the reference?**
A fixed period in which quality was measured and accepted, with its date written down. Move it by decision. A reference of "yesterday" can never see a slow change.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="something on our side changed">

The judged score is low and the topic shares are as usual. What does that point to, and why can the drift number not show it?

<div slot="answer">

Something on your side: the prompt, the model, a document, a tool. Drift compares questions with earlier questions. It never looks at an answer.

</div>
</recall-q>
<recall-q id="r2">

A sample of the first 100 answers each day showed 90% for two weeks, while 79% was true. Why, and what is the repair?

<div slot="answer">

Mornings had few questions about the broken topic, so the fault was almost never in the sample. Give every request the same chance: sort by a hash of the id and take the smallest. A larger morning sample would not help.

</div>
</recall-q>
<recall-q id="r3">

Why does comparing with yesterday miss a slow change, and what is the price of a fixed reference?

<div slot="answer">

Each day differs from the day before by almost nothing, so the number stays small while the total change grows. A fixed reference sees it, but it keeps warning after an accepted change until a person moves it.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="evidently-data-drift,mlops-zoomcamp-monitoring,husain-shankar-evals-faq,anthropic-demystifying-agent-evals"></res-list>
