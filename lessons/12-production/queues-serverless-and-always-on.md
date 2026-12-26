---
id: 12-production/queues-serverless-and-always-on
title: Scale 2: queues, serverless against always-on
build: A cost and cold-start model for one GPU, run three ways: always on, serverless, and behind a queue. It finds the cheapest way that keeps a promise about waiting, and shows two mistakes that make "pay for what you use" the dearest of the three.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["latency-percentile"]
widget: queues-serverless-and-always-on
sources:
  - Runpod, Pricing | https://www.runpod.io/pricing | opened 2026-12-26
  - Runpod, Serverless pricing | https://docs.runpod.io/serverless/pricing | updated 2026-12-11
  - Runpod, Endpoint settings | https://docs.runpod.io/serverless/endpoints/endpoint-configurations | opened 2026-12-26
  - Google Cloud Run, GPU support for services | https://docs.cloud.google.com/run/docs/configuring/services/gpu | opened 2026-12-26
  - Google Cloud Run, About instance autoscaling | https://docs.cloud.google.com/run/docs/about-instance-autoscaling | opened 2026-12-26
  - Google Cloud Run, Billing settings | https://docs.cloud.google.com/run/docs/configuring/billing-settings | opened 2026-12-26
  - Google Cloud Run, GPU best practices | https://docs.cloud.google.com/run/docs/configuring/services/gpu-best-practices | opened 2026-12-26
  - Modal, Cold start performance | https://modal.com/docs/guide/cold-start | opened 2026-12-26
---

Your team built an internal tool that summarises tickets with an open model. It gets 180 requests a day. The GPU under it costs money every hour, and most hours it does nothing.

Three designs are on the table. Keep the GPU running (**always on**). Let a provider start one when a request comes and stop it afterwards ([[serverless]]). Or collect the work and do it in one go (a [[queue|job-queue]]). You will put a price and a waiting time on each.

### What runs on this page

- **The two prices are real.** One H100 at one provider, Runpod, on 26 December 2026: $4.39 an hour when you rent it, $5.89 an hour as serverless.
- **The day is simulated.** 180 requests, most in office hours, 10 seconds of GPU work each. A start takes 90 seconds. We chose these numbers. No model runs and nothing is rented.
- **The settings** of three providers, further down, come from their documentation. We used none of the services for this page.

## Predict

180 requests × 10 seconds is 30 minutes of work a day. At $5.89 an hour that is $2.95. The always-on GPU costs $105.36 a day.

<predict-q id="p-bill" kind="choice">

The serverless GPU starts for a request in 90 seconds, answers, waits 5 more seconds for work and stops. What is on the bill at the end of the day?

- About $3
- <span data-correct>About $30</span>
- About $105

<div slot="reveal">

**$30.58**, ten times the price of the work. 178 of the 180 requests find the GPU asleep. Each of these pays for 90 seconds of loading, 10 of work and 5 of waiting, which is 105. The other 2 come while it is still loading and add nothing, so the bill is 178 × 105 seconds, not 180 × 105.

It is still far less than $105. But every person waits, nearly all of them a minute and a half.

</div>
</predict-q>

## Play

1. Set "stay awake" to **5 min**, then to **30 min**. Watch the waiting and the bill move in opposite directions.
2. Back to **5 s**. Set the cold start to **10 s**. Which of the two numbers improves more?
3. Choose **1,800 requests** and stay awake for **1 h**. Is serverless still a bargain?
4. Choose the day with **a check every minute** and stay awake for **1 min**. What happened to the night?

<idle-lab id="lab"></idle-lab>

The player follows two requests with your settings.

<flow-player flow="one-cold-request" input-from="#lab" title="Two requests and what they cost"></flow-player>

## The idea

A program that answers web requests can start in a second. A model server has to load gigabytes first. The time from the order to the first answer is a [[cold start|cold-start]]. The three designs differ in who pays for it, and how often.

<figure class="hand-note">
<svg viewBox="0 0 460 214" role="img" aria-label="Three ways to pay. Always on: you pay for the idle hours and nobody waits. Serverless: you pay for every start and the first person waits. Queue: you pay for one start per batch and everybody waits, but nobody is watching.">
  <text x="14" y="34" font-size="21">always on</text>
  <text x="150" y="34" font-size="17">you pay for idle hours</text>
  <text x="150" y="56" font-size="15" class="soft">nobody waits</text>
  <text x="14" y="100" font-size="21">serverless</text>
  <text x="150" y="100" font-size="17">you pay for each start</text>
  <text x="150" y="122" font-size="15" class="soft">the first person waits</text>
  <text x="14" y="166" font-size="21">queue</text>
  <text x="150" y="166" font-size="17">you pay for one start per batch</text>
  <path class="ink hl" d="M148 174 Q270 181 396 173"/>
  <text x="150" y="192" font-size="15" class="soft">everybody waits, and nobody is watching</text>
</svg>
</figure>

**Serverless bills more than the work.** At Runpod you are "billed from when a worker starts until it fully stops". That covers loading the model, answering, and a short wait for more work. A serverless hour also costs more than a rented one.

**The window is your dial.** After an answer the GPU stays awake for a while in case another request comes. We call this the **stay-awake window**. A long one gives fewer cold starts and a bigger bill. No setting gives both.

**A queue removes the person.** If nobody is looking at a spinner, a start of 90 seconds is not a problem. Better: 20 jobs can share one start.

<predict-q id="p-share" kind="number" answer="100">

A GPU starts in 90 seconds and works for 10. One start serves one request. How many billed seconds is that? (Ignore the window.)

<div slot="reveal">

**100**, of which 10 are work. If the same start serves 16 requests at once, it is still 100 seconds. That is about 6 per request.

</div>
</predict-q>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 186" role="img" aria-label="The first question is not about money. Is a person waiting for this answer? Yes: always on or serverless. No: a queue.">
  <text x="14" y="32" font-size="19">first question:</text>
  <text x="14" y="62" font-size="20">is a person waiting?</text>
  <path class="ink hl" d="M12 70 Q100 77 196 69"/>
  <path class="ink" d="M66 82 L46 112 M44 100 L45 114 L58 109"/>
  <path class="ink" d="M170 82 L194 112 M182 109 L195 114 L196 100"/>
  <text x="26" y="138" font-size="19">no</text>
  <text x="180" y="138" font-size="19">yes</text>
  <text x="14" y="164" font-size="17">queue</text>
  <text x="150" y="164" font-size="17">then do the sums</text>
</svg>
</figure>

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `REQUESTS` (the 180 arrival times, in seconds), `ALWAYS = 4.39` and `SERVERLESS = 5.89` (dollars an hour), `WORK = 10`, `COLD = 90`, `DAY = 86400`, and `dollars(seconds, rate)`.

### Step 1: where the two prices meet

Serverless costs more per hour and bills fewer hours. At which share of the day do both cost the same?

<py-cell id="s1-meet" title="Step 1 · the break-even" uses="idle_desk">
<script type="text/x-python" data-part="starter">
def break_even(always, serverless):
    # share * serverless hours cost the same as 1 * always hours
    return ____

share = break_even(ALWAYS, SERVERLESS)
print(f"always on, one day:     ${dollars(DAY, ALWAYS):.2f}")
print(f"serverless, all awake:  ${dollars(DAY, SERVERLESS):.2f}")
print(f"they meet at {share:.1%} of the day, {share * 24:.1f} hours awake")
</script>
<script type="text/x-python" data-part="solution">
def break_even(always, serverless):
    # share * serverless hours cost the same as 1 * always hours
    return always / serverless

share = break_even(ALWAYS, SERVERLESS)
print(f"always on, one day:     ${dollars(DAY, ALWAYS):.2f}")
print(f"serverless, all awake:  ${dollars(DAY, SERVERLESS):.2f}")
print(f"they meet at {share:.1%} of the day, {share * 24:.1f} hours awake")
</script>
<script type="text/x-python" data-part="check">
_s = break_even(3.0, 4.0)
assert not _s > 1, f"Your fraction is upside down: a share of the day cannot be {_s:.2f}. Divide always by serverless."
assert _s == 0.75, f"With $3 always on and $4 serverless, the two meet at 0.75 of the day. You returned {_s}. Solve share * serverless = always for share."
assert abs(break_even(ALWAYS, SERVERLESS) - 0.7453) < 0.001, "Use the two arguments, not fixed numbers."
</script>
<div data-hint>Write the equation: share × serverless = always. Divide both sides by serverless.</div>
</py-cell>

At **74.5%** of the day, or 17.9 hours awake. Below that, serverless is cheaper. Note the word: *awake*, not *busy*.

### Step 2: a day on a GPU that sleeps

Go through the requests in order. If the GPU is asleep, this one pays for a cold start. If not, it begins at once.

<py-cell id="s2-day" title="Step 2 · one day, one GPU" uses="idle_desk">
<script type="text/x-python" data-part="starter">
def one_day(arrivals, keep, cold=COLD, work=WORK):
    starts, billed, waits = 0, 0, []
    woke, ready, sleeps = 0, 0, -1            # asleep when the day begins
    for t in arrivals:
        if ____:                              # the GPU is asleep when this request comes
            billed += max(0, sleeps - woke)   # close the last bill
            starts += 1
            woke, ready = t, t + cold         # the meter runs from t, not from ready
            sleeps = ready
        begin = max(t, ready)
        waits.append(begin - t)
        sleeps = max(sleeps, ____)            # after this answer, stay awake for `keep` seconds
    billed += max(0, sleeps - woke)
    return {"starts": starts, "billed": billed, "waits": waits}

for keep in (5, 60, 300, 600, 1800, 3600):
    day = one_day(REQUESTS, keep)
    late = sum(w > 0 for w in day["waits"])
    print(f"stay awake {keep:>4} s: {day['starts']:>3} starts, {day['billed'] / 3600:>4.1f} h awake, "
          f"${dollars(day['billed'], SERVERLESS):>5.2f}, {late:>3} of {len(REQUESTS)} wait")
</script>
<script type="text/x-python" data-part="solution">
def one_day(arrivals, keep, cold=COLD, work=WORK):
    starts, billed, waits = 0, 0, []
    woke, ready, sleeps = 0, 0, -1            # asleep when the day begins
    for t in arrivals:
        if t > sleeps:                        # the GPU is asleep when this request comes
            billed += max(0, sleeps - woke)   # close the last bill
            starts += 1
            woke, ready = t, t + cold         # the meter runs from t, not from ready
            sleeps = ready
        begin = max(t, ready)
        waits.append(begin - t)
        sleeps = max(sleeps, begin + work + keep)   # after this answer, stay awake for `keep` seconds
    billed += max(0, sleeps - woke)
    return {"starts": starts, "billed": billed, "waits": waits}

for keep in (5, 60, 300, 600, 1800, 3600):
    day = one_day(REQUESTS, keep)
    late = sum(w > 0 for w in day["waits"])
    print(f"stay awake {keep:>4} s: {day['starts']:>3} starts, {day['billed'] / 3600:>4.1f} h awake, "
          f"${dollars(day['billed'], SERVERLESS):>5.2f}, {late:>3} of {len(REQUESTS)} wait")
</script>
<script type="text/x-python" data-part="check">
_one = one_day([1000], 5)
assert _one["starts"] == 1, f"One request on a sleeping GPU is one cold start. You counted {_one['starts']}. The GPU sleeps when t is later than `sleeps`."
assert _one["billed"] != 15, "You billed 15 s, so the 90 s of loading are missing. The answer begins at `begin`, not at t: use begin + work + keep."
assert _one["billed"] == 105, f"One request: 90 s to load, 10 s to answer, 5 s awake. That is 105 s. You billed {_one['billed']}. The GPU sleeps at begin + work + keep."
_two = one_day([1000, 1160], 60)
assert _two["waits"] == [90, 0], f"The first answer ends at 1100 and the GPU stays awake until 1160. A request at 1160 is just in time and waits 0 s. Your waits: {_two['waits']}. Compare t with `sleeps`, not with `ready`."
assert one_day([1000, 1161], 60)["waits"] == [90, 90], "A request one second after the GPU fell asleep is a cold start."
assert one_day(REQUESTS, 600)["starts"] == 13, "With 600 s the day of the page has 13 starts. Keep the given lines as they were."
</script>
<div data-hint><code>sleeps</code> is the moment the GPU stops. It is asleep if the request comes later: <code>t > sleeps</code>.</div>
<div data-hint>The answer runs from <code>begin</code> for <code>work</code> seconds, and then the window of <code>keep</code> seconds starts.</div>
</py-cell>

Read the first and the fourth line. With 5 seconds: $30.58, and all 180 people wait. With 10 minutes: $75.07, and 13 wait.

### Step 3: the cheapest way to keep a promise

"Cheap" and "fast" are not a decision. A limit is. Say: at most 10% of the requests may hit a cold start. Find the cheapest choice that keeps to it, with always-on as the fallback.

<py-cell id="s3-cheapest" title="Step 3 · from a limit to a choice" uses="idle_desk" needs="s2-day">
<script type="text/x-python" data-part="starter">
def cheapest(most_waiting):
    best = ("always on", dollars(DAY, ALWAYS))
    for keep in (5, 60, 300, 600, 1800, 3600):
        day = one_day(REQUESTS, keep)
        share = ____                          # the share of requests that wait at all
        cost = dollars(day["billed"], SERVERLESS)
        if ____ and cost < best[1]:           # the promise is kept, and it is cheaper
            best = (f"stay awake {keep} s", cost)
    return best

for limit in (1.0, 0.25, 0.10, 0.05, 0.0):
    name, cost = cheapest(limit)
    print(f"at most {limit:>4.0%} wait: {name:<18} ${cost:.2f} a day")
</script>
<script type="text/x-python" data-part="solution">
def cheapest(most_waiting):
    best = ("always on", dollars(DAY, ALWAYS))
    for keep in (5, 60, 300, 600, 1800, 3600):
        day = one_day(REQUESTS, keep)
        share = sum(w > 0 for w in day["waits"]) / len(day["waits"])
        cost = dollars(day["billed"], SERVERLESS)
        if share <= most_waiting and cost < best[1]:
            best = (f"stay awake {keep} s", cost)
    return best

for limit in (1.0, 0.25, 0.10, 0.05, 0.0):
    name, cost = cheapest(limit)
    print(f"at most {limit:>4.0%} wait: {name:<18} ${cost:.2f} a day")
</script>
<script type="text/x-python" data-part="check">
_n, _c = cheapest(0.10)
assert _n != "stay awake 5 s", "You chose the cheapest window without checking the promise: with 5 s everybody waits. The share is the number of waits above 0, divided by the number of waits, and it must be at most most_waiting."
assert _n != "always on", "A window of 600 s keeps the promise: 13 of 180 wait, which is 7%. Is your share a number between 0 and 1? Divide by len(day['waits'])."
assert _n == "stay awake 600 s" and abs(_c - 75.07) < 0.01, f"At most 10% waiting: 600 s keeps the promise for $75.07. You returned {_n}, ${_c:.2f}."
assert cheapest(0.0)[0] == "always on", "If nobody may wait, only the always-on GPU is left. Even the 3600 s window has 2 cold starts."
assert cheapest(0.25)[0] == "stay awake 300 s", "45 of 180 is exactly 25%. 'At most' includes the limit: use <=."
</script>
<div data-hint><code>sum(w > 0 for w in day["waits"])</code> counts those who wait. Divide by how many there are.</div>
<div data-hint>The promise is kept when <code>share <= most_waiting</code>.</div>
</py-cell>

The stricter the promise, the closer you come to always-on. At 0% it **is** always-on. For 10% you pay $75.07, and for 5% $89.10.

### Step 4: the same day through a queue

Half of these summaries go into a weekly report. Nobody waits for them. So collect the requests, wake one GPU every hour, empty the line and stop at once.

<py-cell id="s4-queue" title="Step 4 · one start for many jobs" uses="idle_desk">
<script type="text/x-python" data-part="starter">
import math

def batch_seconds(jobs, cold=COLD, work=WORK, seats=SEATS):
    """Billed seconds for one run. The GPU answers `seats` jobs at once, then the next `seats`."""
    rounds = ____
    return ____

for every in (900, 3600, DAY):
    runs, billed = 0, 0
    for start in range(every, DAY + every, every):
        jobs = sum(start - every <= t < start for t in REQUESTS)      # what came since the last run
        if jobs:                                                      # an empty line wakes nobody
            runs += 1
            billed += batch_seconds(jobs)
    print(f"every {every:>5} s: {runs:>2} runs, {billed:>4} s billed, ${dollars(billed, SERVERLESS):.2f} a day")
</script>
<script type="text/x-python" data-part="solution">
import math

def batch_seconds(jobs, cold=COLD, work=WORK, seats=SEATS):
    """Billed seconds for one run. The GPU answers `seats` jobs at once, then the next `seats`."""
    rounds = math.ceil(jobs / seats)
    return cold + rounds * work

for every in (900, 3600, DAY):
    runs, billed = 0, 0
    for start in range(every, DAY + every, every):
        jobs = sum(start - every <= t < start for t in REQUESTS)      # what came since the last run
        if jobs:                                                      # an empty line wakes nobody
            runs += 1
            billed += batch_seconds(jobs)
    print(f"every {every:>5} s: {runs:>2} runs, {billed:>4} s billed, ${dollars(billed, SERVERLESS):.2f} a day")
</script>
<script type="text/x-python" data-part="check">
assert batch_seconds(1) == 100, f"One job: 90 s to start and one round of 10 s, so 100. You returned {batch_seconds(1)}. A started round counts in full: round up with math.ceil."
assert batch_seconds(16) == 100, f"16 jobs fit into one round, so 100 s again. You returned {batch_seconds(16)}. Divide by seats before you round."
assert batch_seconds(17) == 110, f"17 jobs need a second round: 90 + 2 * 10 = 110. You returned {batch_seconds(17)}. The start is paid once, not once per round."
assert batch_seconds(180) == 210, "180 jobs are 12 rounds: 90 + 120 = 210."
</script>
<div data-hint>17 jobs with 16 seats need two rounds: <code>math.ceil(jobs / seats)</code>.</div>
<div data-hint>One start, then the rounds: <code>cold + rounds * work</code>.</div>
</py-cell>

**$2.86 a day** with one run an hour, against $30.58 to $105.36 before. The longest delay is about 61 minutes. One run a night costs $0.34.

The queue wins twice: one cold start is shared, and jobs run side by side.

## Break it

<break-it id="b1">

**Experiment 1: a careful colleague adds a health check.** Every minute a monitor sends one short real question, to see that the model answers. The window is 60 seconds.

<predict-q id="b1-p" kind="choice">

What does the serverless GPU cost per day now?

- About $39, as before
- About $105, the always-on price
- <span data-correct>About $141, more than always on</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the check that never sleeps" uses="idle_desk">
<script type="text/x-python" data-part="starter">
checks = list(range(0, DAY, 60))                  # one check a minute
for label, arrivals in (("people only", REQUESTS), ("people + checks", sorted(REQUESTS + checks))):
    for keep in (60, 5):
        day = one_day(arrivals, keep)
        print(f"{label:<16} stay awake {keep:>2} s: {day['starts']:>3} starts, ${dollars(day['billed'], SERVERLESS):.2f}")
print(f"always on: ${dollars(DAY, ALWAYS):.2f}")
</script>
</py-cell>

<div slot="why">

**$141.38.** The check comes before the window ends, every time. So the GPU starts once and never sleeps, at the higher price. All monitors were green, and the bill was almost four times as high.

A window of 5 seconds does not save you: 720 starts and $123.97. The check itself wakes the GPU.

Anything that sends requests can do this: an uptime monitor, a crawler, a retry loop, a forgotten test. Ask the platform about the endpoint's state, watch the real requests, and test with a real question a few times a day.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: forty people at once.** The GPU sleeps. A meeting ends and 40 people press the button. The platform is set to one worker for every request in the line, which Runpod suggests "for max responsiveness". Your GPU could answer 16 at once.

<predict-q id="b2-p" kind="number" answer="40">

How many GPUs start?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one worker each" uses="idle_desk">
<script type="text/x-python" data-part="starter">
import math

def burst(requests, per_worker, keep=5):
    workers = math.ceil(requests / per_worker)
    seconds = workers * (COLD + WORK + keep)
    return workers, seconds, COLD + WORK          # the last answer: everybody starts together

for per_worker in (1, 16):
    workers, seconds, last = burst(40, per_worker)
    print(f"{per_worker:>2} per worker: {workers:>2} GPUs, {seconds:>4} s billed, ${dollars(seconds, SERVERLESS):.2f}, last answer after {last} s")
</script>
</py-cell>

<div slot="why">

**40**, for $6.87. With 16 requests per worker it is 3 GPUs and $0.52. The last person has the answer after 100 seconds in both cases, because everybody waits for a cold start, not for a seat.

Two settings decide this, and they have different names everywhere: how many requests one worker takes at once, and the maximum number of workers. The first is a fact about your model server. Find it with a [load test](#/l/12-production/load-testing). The second is your budget. In our model nobody is slowed down by sharing. On a real GPU each answer gets somewhat slower, so test before you set 16.

</div>
</break-it>

## In real models

What we expect to last:

- **You pay for awake, not for busy.**
- **A cold start is a fixed cost.** Share it, avoid it, or shorten it.
- **Ask first whether a person is waiting.**
- **Anything can wake it.** So decide who may.

<right-now checked="2026-12-26">

**Three providers, the same dial.** From their documentation, read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| | Stay-awake window | Keep some always awake | What is billed |
|---|---|---|---|
| Runpod Serverless | "Idle timeout": 5 s when set up in the console | "Active workers" | From the start of a worker "until it fully stops", loading included |
| Google Cloud Run with a GPU | The platform decides: up to 10 minutes for GPUs | "Minimum instances", "charged at the full rate even when idle" | "The entire lifecycle of each instance" |
| Modal | `scaledown_window`: 60 s, from 2 s to 60 min | `min_containers` | You are "billed for any resources used while the container is idle" |

**What a cold start holds.** Cloud Run says an instance with an L4 or Blackwell GPU starts "in about 5 seconds", and Modal says that containers "boot in about one second". Neither number includes your model. Loading that comes on top. Modal writes that getting ready "can range from seconds to minutes".

**Pulling is not always billed.** At Runpod, fetching the image and a cached model normally happens before the worker starts and is free. Weights that your own code downloads at the start are billed.

**A platform's line is short.** On Cloud Run a request waits for a free instance for up to 10 seconds, or 3.5 times the average start time if that is longer. Then it fails with status 429. It is not a queue for jobs.

**Runpod's rule for scaling by request count** is `ceil((requests in queue + in progress) / value)`. The page recommends the rule for language models, and a value of 1 "for max responsiveness". That is experiment 2.

Sources: [Runpod pricing](https://www.runpod.io/pricing) · [Runpod serverless billing](https://docs.runpod.io/serverless/pricing) · [Runpod settings](https://docs.runpod.io/serverless/endpoints/endpoint-configurations) · [Cloud Run GPU](https://docs.cloud.google.com/run/docs/configuring/services/gpu) · [Cloud Run autoscaling](https://docs.cloud.google.com/run/docs/about-instance-autoscaling) · [Cloud Run billing](https://docs.cloud.google.com/run/docs/configuring/billing-settings) · [Modal](https://modal.com/docs/guide/cold-start)

</right-now>

**What to do with this as an engineer**

1. Split the work: who waits, and who does not. Move the second group to a [queue with a worker](#/l/12-production/streaming-and-background-jobs).
2. Take one real day of arrival times and run it through step 2 with your own start time and your provider's price.
3. Write down the promise ("at most 5% meet a cold start"), then choose the window.
4. Put a key in front of the endpoint and a maximum on the workers before you share the address. A request without a valid key must not wake a GPU.
5. Compare with a host that sells the same model [per token](#/l/12-production/build-or-buy). With so little traffic it may well be the cheapest of all, and the cold start is not your problem.

## Go deeper

### How long should it stay awake?

You do not know when the next request comes. If you did, the choice would be easy. Is it less than 90 seconds away? Wait for it. Longer? Sleep now and pay 90 seconds for the new start. Somebody who knows the future pays the smaller of the two.

You have to choose a window without knowing. How bad can it get? For a gap `g` and a window `k` you pay:

- `g`, if the request comes within the window (`g ≤ k`),
- `k + 90`, if it comes later: the whole window, and then the start.

<py-cell id="d1-ratio" title="Exercise · the worst case of a window" uses="idle_desk">
<script type="text/x-python" data-part="starter">
def gap_cost(gap, keep, cold=COLD):
    """Seconds paid between two requests, without knowing when the second one comes."""
    return ____

def worst_ratio(keep, cold=COLD):
    # the worst gap, against somebody who knows the future
    return max(gap_cost(g, keep, cold) / ____ for g in range(1, 3601))

for keep in (5, 60, 90, 300, 600):
    print(f"window {keep:>3} s: at worst {worst_ratio(keep):.1f} times the best possible")
</script>
<script type="text/x-python" data-part="solution">
def gap_cost(gap, keep, cold=COLD):
    """Seconds paid between two requests, without knowing when the second one comes."""
    return gap if gap <= keep else keep + cold

def worst_ratio(keep, cold=COLD):
    # the worst gap, against somebody who knows the future
    return max(gap_cost(g, keep, cold) / min(g, cold) for g in range(1, 3601))

for keep in (5, 60, 90, 300, 600):
    print(f"window {keep:>3} s: at worst {worst_ratio(keep):.1f} times the best possible")
</script>
<script type="text/x-python" data-part="check">
assert gap_cost(40, 60) == 40, f"The request comes after 40 s and the window is 60 s: you pay 40 s awake and no start. You returned {gap_cost(40, 60)}."
assert gap_cost(60, 60) == 60, "A request at the last second of the window still finds it awake: gap <= keep."
assert gap_cost(200, 60) == 150, f"Gap 200, window 60: 60 s awake, then a start of 90 s. That is 150. You returned {gap_cost(200, 60)}. While it sleeps you pay nothing."
assert abs(worst_ratio(90) - 2.0) < 0.01, f"With the window equal to the cold start, the worst case is 2.0. You got {worst_ratio(90):.2f}. The one who knows the future pays min(g, cold)."
</script>
<div data-hint>Two cases: <code>gap if gap <= keep else keep + cold</code>.</div>
<div data-hint>With perfect knowledge you pay the smaller of waiting and starting: <code>min(g, cold)</code>.</div>
</py-cell>

**A window as long as the cold start costs at most twice the best possible.** The reason fits in one line: you pay at most 90 awake plus 90 for the start, and the best possible in that case is 90. A window of 5 seconds can cost 15.8 times as much, one of 10 minutes 7.7 times.

This is an old puzzle, known as renting or buying skis. It gives you a good starting value without any data. It prices only money. If a waiting person is worth more to you than 90 GPU seconds, stay awake longer. And if you have real arrival times, step 3 beats any rule.

### Awake by the calendar

A window reacts. But you already know when the office opens. Keep one GPU always on from 8 to 18, at the lower price, and let a serverless one take the rest.

<py-cell id="d2-calendar" title="Exercise · a schedule instead of a window" uses="idle_desk">
<script type="text/x-python" data-part="starter">
def by_calendar(start, end, keep):
    outside = [t for t in REQUESTS if ____]              # not between start and end o'clock
    night = one_day(outside, keep)
    cost = ____ + dollars(night["billed"], SERVERLESS)   # the always-on hours, then the rest
    return cost, sum(w > 0 for w in night["waits"])

for start, end in ((9, 17), (8, 18), (7, 19)):
    cost, late = by_calendar(start, end, keep=5)
    print(f"always on {start}-{end}: ${cost:.2f} a day, {late} of 180 wait")
</script>
<script type="text/x-python" data-part="solution">
def by_calendar(start, end, keep):
    outside = [t for t in REQUESTS if not start * 3600 <= t < end * 3600]
    night = one_day(outside, keep)
    cost = (end - start) * ALWAYS + dollars(night["billed"], SERVERLESS)
    return cost, sum(w > 0 for w in night["waits"])

for start, end in ((9, 17), (8, 18), (7, 19)):
    cost, late = by_calendar(start, end, keep=5)
    print(f"always on {start}-{end}: ${cost:.2f} a day, {late} of 180 wait")
</script>
<script type="text/x-python" data-part="check">
_c, _l = by_calendar(8, 18, 5)
assert _l != 166, "You kept the 166 requests inside office hours. The serverless GPU takes the others: not start * 3600 <= t < end * 3600."
assert _l == 14, f"14 requests come before 8 or after 18. You counted {_l}. t is in seconds, so multiply the hours by 3600."
assert abs(_c - 46.31) < 0.01, f"10 hours at $4.39 and a few short starts make $46.31. You returned ${_c:.2f}. The always-on hours use ALWAYS, the rest SERVERLESS."
assert by_calendar(0, 24, 5) == (24 * ALWAYS, 0), "Always on for 24 hours should cost exactly the always-on price."
</script>
<div data-hint><code>not start * 3600 <= t < end * 3600</code></div>
<div data-hint>The always-on part is <code>(end - start) * ALWAYS</code>.</div>
</py-cell>

**$46.31, and 14 people wait.** The window of 10 minutes gave nearly the same waiting (13) for $75.07. What you know about your traffic is worth more than a better reaction. The price is one more thing to build: a router that knows which of the two is awake, and a job that starts the machine before 8.

### What to shorten, and what it saves

A cold start has parts, and each needs another cure.

| Part | What helps |
|---|---|
| Finding a free GPU | A second GPU type or region. Nothing in your code |
| Fetching the image | Providers that keep it on the machine. A small image |
| Fetching the weights | A copy next to the GPU: the provider's model cache, a disk, a bucket in the same region. Never a public download at every start |
| Loading into GPU memory | A smaller or [[quantised|quantization]] model, a file format that loads fast |
| Getting the engine ready | A saved cache of this work, a snapshot of the loaded process |

Google's advice for models under 10 GB is that they may live in the image. For larger ones it recommends a parallel download from its own storage. Measure the parts on a machine that has never seen your model. The second start is always the friendly one.

In our day with a 5-second window, a start of 10 seconds instead of 90 brings the bill from $30.58 to $7.36. No window does that.

### When a client gives up too early

The start takes 90 seconds. The browser, or a proxy on the way, gives up after 30 and tries again. What happens depends on the platform, but three things are likely. The first request may still be worked on, for nobody. The second joins the line. And the person sees an error although everything works.

So the client's [timeout](#/l/12-production/rate-limits-and-timeouts) must be longer than the cold start, or the page must say "starting, about a minute". The clean way is to accept the request at once, give back a job number and let the page ask for the result. That is the queue again, with a person at the other end.

### Which queue wakes the worker?

A queue does not run by itself. Something must look at it and start a worker.

- **A clock.** Every hour, as in step 4. Simple, and the delay is easy to promise.
- **The length of the line.** Start when 16 jobs wait. Add a clock as well, or the 15th job waits for ever.
- **The age of the oldest job.** Start when it is 20 minutes old. This one is a promise in the user's words, so prefer it.

All three need the same care as any worker: a lease, a limit on tries, and a job that may run twice without harm. [Background jobs](#/l/12-production/streaming-and-background-jobs) builds these. For models that you call through an API there is a fourth way: the vendor's [batch endpoint](#/l/12-production/batching-for-cost) is a queue with a discount.

### Who may wake it?

An open endpoint that scales to zero looks harmless: no traffic, no cost. It is the opposite. Every request from anybody starts a GPU at $5.89 an hour, and a script can keep it awake for $141.36 a day per worker.

- Check the caller's key **before** the request reaches the GPU platform's line, for example in a [gateway](#/l/12-production/a-model-gateway).
- A service must refuse to start when its key is empty. [Kubernetes for model servers](#/l/12-production/kubernetes-for-model-servers) shows a server that starts wide open in this case.
- Set the maximum number of workers and a spending limit.

### Trade-offs

| | Always on | Serverless | Queue |
|---|---|---|---|
| Good for | Steady traffic, chat | Rare or irregular use, prototypes, many small models | Reports, imports, evals, embeddings |
| You wait | Never, until it is full | At each cold start | By design |
| You pay for | Every hour | Starts, windows, work | One start per batch, work |
| Main risk | Idle money. One machine is one point of failure | A surprise bill, no free GPU at the wrong moment | A line that nobody watches |
| Watch | Share of busy hours | Cold starts per day, hours awake | Age of the oldest job |

The three mix well. One service can keep one GPU always on for chat, add serverless ones at the peak, and let the same always-on GPU do queued jobs at night. When and how to add machines under steady load is the topic of [GPU serving and autoscaling](#/l/12-production/gpu-serving-and-autoscaling).

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| Serverless costs as much as always on | A monitor or a crawler keeps it awake | Hours awake per day. List who called at 3 in the morning |
| Every first request of the day fails | The client's timeout is shorter than the cold start | Send one request to a sleeping endpoint, with the real client |
| Forty GPUs for forty requests | One request per worker | The setting for requests per worker, and the maximum |
| Cold starts got slower after a release | A bigger image, or weights that are now downloaded at the start | Time each part of the start, before and after |
| The worker stops while it loads | The platform's limit for the start is too short | Its setting for the start time. Runpod's default is 420 s |
| Jobs stay in the line overnight | Nothing wakes the worker, or it died | An alert on the age of the oldest job |
| The estimate was right and the bill is wrong | You counted busy seconds | Multiply starts × (start + window), then add the work |

### Harder exercises

1. Run step 2 with `make_day(times=10)`, which is 1,800 requests. Which window is cheapest if at most 1% may wait, and does serverless still beat always-on?
2. Add a second price: $2.89, another version of the chip that takes 15 seconds per answer. Which design changes most?
3. Move half of the requests, every second one, into the hourly queue. What does the rest cost with a window of 10 minutes, and is the sum lower than before? Explain why it is not half.
4. Write a rule that starts the queue's worker when the oldest job is 20 minutes old. Compare its bill with the hourly clock.

### Interview questions

**When is serverless cheaper than an always-on GPU?**
When the hours it is awake, times its price, are less than the whole day at the rental price. With $5.89 against $4.39 that is below 74.5% of the day. Awake includes loading and waiting, so the number of starts matters more than the seconds of work.

**Your serverless endpoint is used 30 minutes a day and costs as much as a rented GPU. Where do you look?**
At what keeps it awake: monitors, crawlers, retries, a long window. Then at the number of starts times the cost of one.

**How do you choose the stay-awake window without data?**
As long as the cold start. That is never worse than twice the best choice in money. Then replace it with a simulation on real arrivals and a promise about waiting.

**A team wants a GPU for nightly reports. What do you propose?**
A queue and one short run. One start for the whole batch, answers in parallel, an alert on the oldest job. For our 180 jobs that is 210 billed seconds.

**What does a scale-to-zero service need before you make it public?**
A key check in front of it, a maximum number of workers, a spending limit, a client that can wait for a cold start, and a log that shows who woke it.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What do you pay for on a serverless GPU besides the answers?

<div slot="answer">

For loading the model at every cold start, and for the time it stays awake after the last answer. On our day 30 minutes of work became 5.2 billed hours.

</div>
</recall-q>
<recall-q id="r2" answer="74.5%">

Always on costs $4.39 an hour, serverless $5.89. Up to which share of the day is serverless cheaper, and the share of what?

<div slot="answer">

4.39 ÷ 5.89 = 74.5% of the day, counted in hours *awake*, not busy. That is 17.9 hours.

</div>
</recall-q>
<recall-q id="r3">

Why is a queue so much cheaper, and what do you give up?

<div slot="answer">

Many jobs share one cold start and run side by side: $2.86 a day in hourly runs. You give up the quick answer. The longest delay was about an hour. So use it where nobody waits.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="runpod-serverless-billing,runpod-endpoint-settings,cloud-run-gpu,cloud-run-autoscaling,modal-cold-start"></res-list>
