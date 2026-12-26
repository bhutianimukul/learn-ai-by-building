---
id: 12-production/gpu-serving-and-autoscaling
title: Scale 1: GPU serving and autoscaling
build: An autoscaling policy that reads the queue and the tokens that come in, gives GPUs back slowly, and keeps enough machines warm for the minutes in which a new one is still starting. It runs in a simulated hour.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["latency-percentile"]
widget: gpu-serving-and-autoscaling
sources:
  - vLLM production stack, Autoscaling with KEDA | https://docs.vllm.ai/projects/production-stack/en/latest/use_cases/autoscaling-keda.html | opened 2026-12-26
  - vLLM, Production metrics | https://docs.vllm.ai/en/stable/usage/metrics/ | opened 2026-12-26
  - vLLM, Optimization and tuning | https://docs.vllm.ai/en/latest/configuration/optimization/ | opened 2026-12-26
  - Kubernetes, Horizontal Pod Autoscaling | https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/ | opened 2026-12-26
  - KEDA, ScaledObject specification | https://keda.sh/docs/latest/reference/scaledobject-spec/ | opened 2026-12-26
  - KEDA, Prometheus scaler | https://keda.sh/docs/latest/scalers/prometheus/ | opened 2026-12-26
  - KEDA, Cron scaler | https://keda.sh/docs/latest/scalers/cron/ | opened 2026-12-26
  - Google Cloud, Best practices for autoscaling LLM inference with GPUs | https://cloud.google.com/kubernetes-engine/docs/best-practices/machine-learning/inference/autoscaling | updated 2026-12-16
  - Feedly, Fast autoscaling on GPUs | https://feedly.com/engineering/posts/fast-autoscaling-on-gpus | 2026-09-02
---

You run an open model on your own GPUs. At night one GPU is bored. At nine in the morning four are not enough. An **autoscaler** is the loop that changes the number for you: it looks at a signal, decides how many machines there should be, and orders or returns some.

You know this from web servers. Two things are different here. The usual signals, CPU and even "GPU utilisation", say little. And a new machine is not there in 20 seconds. It needs minutes, and those minutes decide the design.

### What runs on this page

- **An hour of traffic is simulated.** No model runs and no GPU is used. One pretend GPU answers 16 requests at once, 20 seconds each, 500 tokens per answer. We chose these numbers so that you can check them by hand.
- **The start time is real.** A company published how long its new GPU machines needed: 15 min 21 s before some work, 5 min 50 s after it. We use both.
- **The configuration file** further down follows the tools' documentation. We did not run it on a cluster.

## Predict

One GPU can answer 0.8 requests a second. Traffic jumps from 0.6 to 3 requests a second and stays there. The autoscaler sees it at once and orders GPUs. Each needs 350 seconds before it can answer.

<predict-q id="p-line" kind="choice">

How many requests are waiting when the first new GPU is ready?

- About 50
- About 250
- <span data-correct>About 800</span>

<div slot="reveal">

**About 770.** Every second 3 arrive and 0.8 are answered, so the line grows by 2.2. Over 350 seconds that is 2.2 × 350 = 770.

The autoscaler did nothing wrong. It was not slow to decide. It was slow to *have* the machine.

</div>
</predict-q>

## Play

The rush lasts from minute 10 to minute 40.

1. Read the first result. Then set the start time to **1 min**, and to **15 min 21 s**. What changes more, the waiting or the bill?
2. Back to **5 min 50 s**. Choose **queue only**, and look at the GPUs around minute 25.
3. Choose **tokens out only**. Why does it climb so slowly?
4. Choose **queue + tokens in**. What is the smallest number of GPUs to keep so that nobody waits?

<scale-lab id="lab"></scale-lab>

The player walks through your hour.

<flow-player flow="one-rush" input-from="#lab" title="One rush, from the order to the answer"></flow-player>

## The idea

A copy of the model server on its own GPU is a [[replica]]. Changing how many you have, by rule, is [[autoscaling]]. Every such rule answers three questions.

<figure class="hand-note">
<svg viewBox="0 0 460 206" role="img" aria-label="Three questions of an autoscaler. One, what do I look at: the queue and the tokens that come in. Two, how fast do I go down: slowly, after five minutes. Three, who answers until the new GPU is there: the ones you kept warm. The third is marked.">
  <text x="14" y="34" font-size="20">1  what do I look at?</text>
  <text x="44" y="58" font-size="16" class="soft">the line, and the tokens that come in</text>
  <text x="14" y="98" font-size="20">2  how fast do I go down?</text>
  <text x="44" y="122" font-size="16" class="soft">up at once, down after 5 minutes</text>
  <text x="14" y="162" font-size="20">3  who answers until the new one is there?</text>
  <path class="ink hl" d="M12 170 Q190 177 384 169"/>
  <text x="44" y="194" font-size="16" class="soft">only the GPUs you already keep</text>
</svg>
</figure>

**1. The signal.** There are four candidates:

| Signal | What it tells you | Its weak spot |
|---|---|---|
| GPU utilisation | The GPU was doing *something* | High with one request, high with sixteen |
| Tokens out | What you deliver now | Can never exceed what your GPUs can do |
| Requests waiting | You are already too small | Zero when all is well, whether you have two spare GPUs or none |
| Tokens in | What is being asked of you | Must be counted before the server, and answer lengths are an estimate |

The number of waiting requests is the [[queue depth|queue-depth]]. It notices trouble. "Tokens in", the requests that arrive each second times the tokens of an average answer, knows the size of the job. You will use both and take the larger answer.

<predict-q id="p-size" kind="number" answer="5">

The rush brings 3 requests a second, 500 tokens each. One GPU makes 400 tokens a second. You plan to fill a GPU to 80%, so 320. How many GPUs?

<div slot="reveal">

**5.** 3 × 500 = 1,500 tokens a second. 1,500 ÷ 320 = 4.7, so 5. Four could just do it, at 94% full. The [load test](#/l/12-production/load-testing) shows why you do not plan for that.

</div>
</predict-q>

**2. Going down.** A signal wobbles. If you follow every wobble, you return a GPU, need it again, and pay for another start. So the usual rule is: up at once, down only when it has been quiet for a while. That while is the [[stabilization window|stabilization-window]].

**3. The gap.** From the order to the first answer a new replica fetches its image, loads the weights and prepares the model. That is a [[cold start|cold-start]]. No signal makes it shorter. Until it ends, only the GPUs you already have can answer.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="A line in time. The rush begins, the order goes out almost at once, and the first answer of the new GPU comes 350 seconds later. The line of waiting requests grows as a triangle in between. Below: a better signal moves the order. It does not move the start.">
  <path class="ink" d="M24 118 L440 118"/>
  <path class="ink" d="M60 110 V126 M84 110 V126 M330 110 V126"/>
  <path class="ink hl" d="M62 116 L328 40 L330 116 Z"/>
  <text x="20" y="146" font-size="15">rush</text>
  <text x="70" y="146" font-size="15">order</text>
  <text x="276" y="146" font-size="15">first answer</text>
  <text x="120" y="60" font-size="16">the line grows</text>
  <text x="146" y="106" font-size="15" class="soft">350 s of cold start</text>
  <text x="20" y="178" font-size="16" class="soft">a better signal moves the order. it does not move the start.</text>
</svg>
</figure>

## Code along

### Step 1: how many GPUs is this?

Turn requests into tokens, and tokens into GPUs. `share` is how full you want a GPU to be.

<py-cell id="s1-size" title="Step 1 · from requests to GPUs">
<script type="text/x-python" data-part="starter">
import math

def gpus_for(rate, tokens, one_gpu, share):
    demand = ____                          # tokens a second that are asked of you
    useful = ____                          # tokens a second that one GPU should carry
    return math.ceil(demand / useful - 1e-9)      # the tiny number absorbs rounding errors

print("quiet:", gpus_for(0.6, 500, one_gpu=400, share=0.8))
print("rush: ", gpus_for(3.0, 500, one_gpu=400, share=0.8))
print("rush, answers twice as long:", gpus_for(3.0, 1000, one_gpu=400, share=0.8))
</script>
<script type="text/x-python" data-part="solution">
import math

def gpus_for(rate, tokens, one_gpu, share):
    demand = rate * tokens                 # tokens a second that are asked of you
    useful = one_gpu * share               # tokens a second that one GPU should carry
    return math.ceil(demand / useful - 1e-9)      # the tiny number absorbs rounding errors

print("quiet:", gpus_for(0.6, 500, one_gpu=400, share=0.8))
print("rush: ", gpus_for(3.0, 500, one_gpu=400, share=0.8))
print("rush, answers twice as long:", gpus_for(3.0, 1000, one_gpu=400, share=0.8))
</script>
<script type="text/x-python" data-part="check">
_g = gpus_for(3.0, 500, one_gpu=400, share=0.8)
assert _g != 4, "You got 4 for the rush. That fills each GPU to 94%. Plan with only a share of what a GPU can do: useful = one_gpu * share."
assert _g == 5, f"The rush asks for 3 * 500 = 1,500 tokens a second, and one GPU should carry 400 * 0.8 = 320. That makes 5 GPUs. You returned {_g}. demand is rate * tokens, useful is one_gpu * share."
assert gpus_for(0.6, 500, one_gpu=400, share=0.8) == 1, "The quiet hour asks for 300 tokens a second, and one GPU carries 320. That is 1."
assert gpus_for(3.0, 1000, one_gpu=400, share=0.8) == 10, "Answers twice as long are twice the work: 3,000 / 320 is 9.4, so 10. Does your demand use the tokens?"
assert gpus_for(2.56, 500, one_gpu=400, share=0.8) == 4, "2.56 requests a second are exactly 4 GPUs of 320 tokens. Keep the last line as it was."
</script>
<div data-hint>Requests a second times tokens per request gives tokens a second: <code>rate * tokens</code>.</div>
<div data-hint>A GPU that can make 400 and should be 80% full carries <code>one_gpu * share</code>.</div>
</py-cell>

Answers twice as long need twice the GPUs, with the same number of requests. This is why "requests per second", the web server's favourite, is a poor signal on its own.

### Step 2: ask both signals

`seen` is what the autoscaler sees when it looks: `waiting` requests, and `tokens_in` a second over the last minute. For the queue we use the rule of vLLM's own example: one replica for every 5 waiting requests.

<py-cell id="s2-ask" title="Step 2 · the larger answer wins" uses="scale_desk">
<script type="text/x-python" data-part="starter">
import math

def wanted(seen, low, high):
    by_tokens = math.ceil(seen["tokens_in"] / 320 - 1e-9)
    by_queue = ____                        # one GPU for every 5 waiting requests, rounded up
    asked = ____                           # the larger answer wins
    return min(high, max(low, asked))      # never fewer than low, never more than high

print("quiet:           ", wanted({"tokens_in": 300, "waiting": 0}, low=1, high=8))
print("rush, line empty:", wanted({"tokens_in": 1500, "waiting": 0}, low=1, high=8))
print("a long line:     ", wanted({"tokens_in": 1500, "waiting": 660}, low=1, high=8))
</script>
<script type="text/x-python" data-part="solution">
import math

def wanted(seen, low, high):
    by_tokens = math.ceil(seen["tokens_in"] / 320 - 1e-9)
    by_queue = math.ceil(seen["waiting"] / 5)      # one GPU for every 5 waiting requests, rounded up
    asked = max(by_tokens, by_queue)       # the larger answer wins
    return min(high, max(low, asked))      # never fewer than low, never more than high

print("quiet:           ", wanted({"tokens_in": 300, "waiting": 0}, low=1, high=8))
print("rush, line empty:", wanted({"tokens_in": 1500, "waiting": 0}, low=1, high=8))
print("a long line:     ", wanted({"tokens_in": 1500, "waiting": 660}, low=1, high=8))
</script>
<script type="text/x-python" data-part="check">
_w = lambda t, q, lo=1, hi=8: wanted({"tokens_in": t, "waiting": q}, lo, hi)
assert _w(1500, 0) == 5, f"An empty line does not mean that the rush is over: 1,500 tokens a second still need 5 GPUs. You returned {_w(1500, 0)}. Take the larger of the two answers, max(by_tokens, by_queue)."
assert _w(300, 12) == 3, f"12 waiting requests, one GPU for every 5, rounded up: 3. You returned {_w(300, 12)}. Use math.ceil(seen['waiting'] / 5)."
assert _w(960, 12) == 3, f"Both signals ask for 3, so the answer is 3. You returned {_w(960, 12)}. Do not add them: both describe the same load."
assert _w(1500, 660) == 8, "660 waiting requests ask for 132 GPUs. The limit high must hold: 8."
assert _w(0, 0, lo=2) == 2, "With nothing to do, keep `low` GPUs."
</script>
<div data-hint><code>math.ceil(seen["waiting"] / 5)</code>. With <code>//</code> four waiting requests would ask for nobody.</div>
<div data-hint>The two answers describe the same load from two sides. Take <code>max(by_tokens, by_queue)</code>.</div>
</py-cell>

660 waiting requests ask for 132 GPUs. The rule does not know that seven are already on their way. The line that saves you is `high`. It is also the largest bill you can get, so choose it as you would choose a spending limit.

### Step 3: up at once, down slowly

`asks` holds every answer of the last 5 minutes, the newest last. Going up, follow the newest. Going down, go only as low as the *highest* number that was asked for in that time. Then your policy runs through the hour.

<py-cell id="s3-settle" title="Step 3 · the five-minute memory" uses="scale_desk" needs="s2-ask">
<script type="text/x-python" data-part="starter">
def settle(have, asks):
    if asks[-1] >= have:
        return asks[-1]                    # up: at once
    return min(have, ____)                 # down: only as far as the last 5 minutes allow

print(settle(1, [1, 1, 5]), settle(5, [5, 5, 1]), settle(5, [1, 1, 1]))

hour = run(wanted, low=1, high=8, cold=350, settle=settle)
show(hour)
line("queue + tokens in", hour)
</script>
<script type="text/x-python" data-part="solution">
def settle(have, asks):
    if asks[-1] >= have:
        return asks[-1]                    # up: at once
    return min(have, max(asks))            # down: only as far as the last 5 minutes allow

print(settle(1, [1, 1, 5]), settle(5, [5, 5, 1]), settle(5, [1, 1, 1]))

hour = run(wanted, low=1, high=8, cold=350, settle=settle)
show(hour)
line("queue + tokens in", hour)
</script>
<script type="text/x-python" data-part="check">
assert settle(1, [1, 1, 5]) == 5, "Going up must be immediate. Keep the first two lines."
assert settle(5, [5, 5, 1]) == 5, f"Somebody asked for 5 within the last 5 minutes, so keep 5. You returned {settle(5, [5, 5, 1])}. Take the highest of the asks, max(asks), not the newest."
assert settle(5, [1, 1, 1]) == 1, "Five quiet minutes: now you may go down to 1."
assert settle(8, [4, 2, 1]) == 4, f"The highest ask was 4, so go down to 4 and no lower. You returned {settle(8, [4, 2, 1])}."
_h = run(wanted, low=1, high=8, cold=350, settle=settle)
assert _h["p95"] == 214 and round(_h["gpu_minutes"], 1) == 242.5, f"The hour should give 214 seconds and 242.5 GPU minutes. Yours gives {_h['p95']} and {_h['gpu_minutes']:.1f}. Did wanted from step 2 pass its check?"
</script>
<div data-hint>"The highest number asked for in the window" is <code>max(asks)</code>.</div>
<div data-hint>If your GPUs disappear at the first quiet look, you used <code>asks[-1]</code> or <code>min(asks)</code>.</div>
</py-cell>

A good policy, and still 5 in 100 people wait more than 214 seconds. Follow the rush from minute 10. The first order takes the number to 2, because the tokens are averaged over the last minute. By minute 11 the line asks for 8, the maximum. Then one GPU answers alone, with eight paid, and the line reaches 776 in minute 16. In minute 17 eight are ready, and by minute 20 the line is empty. The number stays at 8 for five more minutes and falls to 5 in minute 25, which the tokens still ask for. The policy is not the problem any more.

### Step 4: how many do you keep warm?

Find the smallest number of GPUs to keep, `low`, at which 95 of 100 requests start within `limit` seconds.

<py-cell id="s4-floor" title="Step 4 · the smallest floor that keeps the promise" uses="scale_desk" needs="s2-ask,s3-settle">
<script type="text/x-python" data-part="starter">
def smallest_floor(limit, cold):
    for low in range(1, 9):                # try the cheap ones first
        hour = run(wanted, low=low, high=8, cold=cold, settle=settle)
        if ____:                           # is the promise kept?
            return low
    return None

for cold in (60, 350, 921):
    print(f"cold start {cold:>3} s: keep {smallest_floor(10, cold)}")

line("keep 1", run(wanted, low=1, settle=settle))
line("keep 4", run(wanted, low=4, settle=settle))
line("always 4, no scaling", run(fixed, low=4))
</script>
<script type="text/x-python" data-part="solution">
def smallest_floor(limit, cold):
    for low in range(1, 9):                # try the cheap ones first
        hour = run(wanted, low=low, high=8, cold=cold, settle=settle)
        if hour["p95"] <= limit:           # is the promise kept?
            return low
    return None

for cold in (60, 350, 921):
    print(f"cold start {cold:>3} s: keep {smallest_floor(10, cold)}")

line("keep 1", run(wanted, low=1, settle=settle))
line("keep 4", run(wanted, low=4, settle=settle))
line("always 4, no scaling", run(fixed, low=4))
</script>
<script type="text/x-python" data-part="check">
_f = smallest_floor(10, 350)
assert _f != 1, "You returned 1, where 95 in 100 wait up to 214 seconds. The promise is kept when hour['p95'] is at most limit."
assert _f == 4, f"With a cold start of 350 s and a limit of 10 s you need to keep 4. You returned {_f}. The test is hour['p95'] <= limit."
assert smallest_floor(10, 60) == 1, "With a cold start of 60 s one GPU is enough: 95 in 100 wait at most 1 second."
assert smallest_floor(100, 350) == 3, f"With a limit of 100 s, keeping 3 is enough (60 s). You returned {smallest_floor(100, 350)}. Use the function's limit, not a fixed 10."
</script>
<div data-hint>The result of a run has the key <code>"p95"</code>: the wait that 95 in 100 stay under.</div>
<div data-hint><code>hour["p95"] &lt;= limit</code>. The loop starts with the cheapest, so the first that passes is the answer.</div>
</py-cell>

With a cold start of one minute, one warm GPU is enough. With 5 min 50 s you keep four, and four can carry the whole rush alone. **At that point the autoscaler neither protects nor saves.** You pay for four GPUs in every quiet hour too, and it helps only with a rush bigger than this one.

"Always 4" is even cheaper in this hour, 240 GPU minutes against 274, because the autoscaler goes to 5 during the rush. Go deeper finds a way to keep the promise with 226, and with one GPU in the quiet hours.

## Break it

<break-it id="b1">

**Experiment 1: the queue alone.** The queue rule of step 2 is the one in vLLM's tutorial, and it is easy to set up. Drop the tokens and use only the queue.

<predict-q id="b1-p" kind="number" answer="1">

The rush runs from minute 10 to 40. By minute 20 eight GPUs have emptied the line. How many are ready in minute 27?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · only the queue" uses="scale_desk">
<script type="text/x-python" data-part="starter">
hour = run(by_queue, low=1, high=8, cold=350)
show(hour)
line("queue only", hour)
line("queue + tokens in", run(wanted, low=1, high=8, cold=350))
</script>
</py-cell>

<div slot="why">

**One.** Eight GPUs emptied the line. An empty line asks for 0 GPUs, so after five quiet minutes the autoscaler returned seven of them, in the middle of the rush. The line grew back to over 700, and the same thing happened again.

A queue is an *error* signal. It is zero when the size is right and also when it is far too large. It cannot tell you that the eight GPUs are the reason it is empty. The bill is the worst of both worlds: 334 GPU minutes against 242, and 58% of the requests wait longer than 10 seconds instead of 26%.

The queue is still worth reading. It catches what your estimate of the tokens gets wrong. It must not be the only voice on the way down.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: count what comes out.** Tokens *out* are easy to get, because the model server reports them. Use them instead of tokens in, with the same 320 per GPU.

<predict-q id="b2-p" kind="number" answer="2">

One GPU is ready and completely full. It makes 400 tokens a second. The rush needs 5 GPUs. How many does this policy ask for?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · tokens out" uses="scale_desk">
<script type="text/x-python" data-part="starter">
hour = run(by_tokens_out, low=1, high=8, cold=350)
show(hour)
line("tokens out only", hour)
line("tokens in only", run(by_tokens_in, low=1, high=8, cold=350))
</script>
</py-cell>

<div slot="why">

**Two.** 400 ÷ 320 = 1.25, so 2. Two full GPUs make 800, which asks for 3. Three ask for 4. Each step waits for a whole cold start, and the fifth GPU is ready in minute 34 of a rush that began in minute 10. At its longest the line held more than 1,400 requests, and 85% of all requests waited too long.

What comes out is capped by what you have. A signal with a ceiling cannot tell you how far above the ceiling the demand is. The same is true of CPU at 100%, and of GPU utilisation.

Measure demand where it arrives, in the [gateway](#/l/12-production/a-model-gateway) or the router, before anything can hold it back.

</div>
</break-it>

## In real models

What we expect to last:

- **Demand is counted at the door, trouble in the line.** Use both.
- **The start time sets the floor.** A better policy cannot buy back those minutes.
- **The maximum is a budget.**
- **Up fast, down slowly.** A GPU returned too early is paid twice.

<right-now checked="2026-12-26">

**vLLM's metric names.** `vllm:num_requests_waiting` is the "Number of requests waiting to be processed", `vllm:num_requests_running` those being answered, `vllm:generation_tokens` the tokens that came out, and `vllm:kv_cache_usage_perc` how full its working memory is (1 means 100%).

**vLLM's production stack** has a tutorial for autoscaling with KEDA, a Kubernetes add-on that turns outside metrics into replica numbers. Its first example scales on the waiting requests alone: threshold 5, at least 1 and at most 3 replicas. In our simulation that kind of rule went up and down during the rush.

**Google's guide** for GPUs on its Kubernetes service (updated 16 December 2026) recommends the queue size "to maximize throughput and minimize cost within a certain target latency threshold", and to start "with a value between 3-5". For stricter latency it recommends the number of requests being answered. About GPU utilisation it says that it "does not measure how much work is being done while the GPU is active".

**Kubernetes defaults.** The autoscaler looks every 15 seconds, ignores differences under 10%, goes up without a delay, and keeps the highest recommendation of the last 5 minutes on the way down. With several metrics it takes the largest answer. Those are your steps 2 and 3.

Sources: [vLLM metrics](https://docs.vllm.ai/en/stable/usage/metrics/) · [vLLM production stack: KEDA](https://docs.vllm.ai/projects/production-stack/en/latest/use_cases/autoscaling-keda.html) · [Google Cloud](https://cloud.google.com/kubernetes-engine/docs/best-practices/machine-learning/inference/autoscaling) · [Kubernetes](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/)

</right-now>

### Where do 15 minutes go?

A company runs its translation model with vLLM. When traffic rises, a new machine needs 15 min 21 s. What would you look at first?

<wild-card id="feedly-gpu-cold-start" ask></wild-card>

**What to do with this as an engineer**

1. [Load test](#/l/12-production/load-testing) one GPU with your own requests. Every number above hangs on "what one GPU can do".
2. Measure your cold start in phases, on a new machine, not on one that has the image already.
3. Count requests and tokens at the door. Set the floor from the start time and the size of your jumps.
4. Set the maximum with whoever pays the bill.
5. Replay a real busy day through a simulation like this one before you trust the settings.

## Go deeper

### The arithmetic of a rush

You do not need a simulation for a first answer. While you wait for the machines, the line grows by what arrives minus what you can do. Afterwards it shrinks by what you can do minus what arrives. Write both.

<py-cell id="d1-rush" title="Exercise · the line, and the time to clear it" uses="scale_desk">
<script type="text/x-python" data-part="starter">
def rush_math(rate, before, after, cold, one=0.8):
    """rate: requests a second. before, after: GPUs ready before and after the start. one: requests a second per GPU."""
    in_line = ____                         # how long the line is when the new GPUs are ready
    spare = after * one - rate             # what you can do beyond the new arrivals
    if spare <= 0:
        return round(in_line), None        # the line never gets shorter
    return round(in_line), round(____)     # seconds until the line is empty

print("5 GPUs:", rush_math(3, before=1, after=5, cold=350))
print("8 GPUs:", rush_math(3, before=1, after=8, cold=350))
print("3 GPUs:", rush_math(3, before=1, after=3, cold=350))
print("simulated, tokens in only:", max(m["waiting"] for m in run(by_tokens_in)["minutes"]))
</script>
<script type="text/x-python" data-part="solution">
def rush_math(rate, before, after, cold, one=0.8):
    """rate: requests a second. before, after: GPUs ready before and after the start. one: requests a second per GPU."""
    in_line = (rate - before * one) * cold      # how long the line is when the new GPUs are ready
    spare = after * one - rate             # what you can do beyond the new arrivals
    if spare <= 0:
        return round(in_line), None        # the line never gets shorter
    return round(in_line), round(in_line / spare)     # seconds until the line is empty

print("5 GPUs:", rush_math(3, before=1, after=5, cold=350))
print("8 GPUs:", rush_math(3, before=1, after=8, cold=350))
print("3 GPUs:", rush_math(3, before=1, after=3, cold=350))
print("simulated, tokens in only:", max(m["waiting"] for m in run(by_tokens_in)["minutes"]))
</script>
<script type="text/x-python" data-part="check">
_a = rush_math(3, before=1, after=5, cold=350)
assert _a[0] != 1050, "You let the whole rush pile up: 3 * 350. The GPU you have goes on answering. Subtract before * one."
assert _a[0] == 770, f"The line grows by 3 - 0.8 = 2.2 a second for 350 seconds: 770. You returned {_a[0]}."
assert _a[1] == 770, f"Five GPUs do 4 a second while 3 arrive, so the line shrinks by 1 a second and needs 770 seconds. You returned {_a[1]}. Divide the line by spare."
assert rush_math(3, before=1, after=8, cold=350) == (770, 226), f"Eight GPUs do 6.4 a second, so 770 / 3.4 = 226 seconds. You returned {rush_math(3, before=1, after=8, cold=350)}."
assert rush_math(3, before=1, after=3, cold=350)[1] is None, "Three GPUs do 2.4 a second. The line never gets shorter."
</script>
<div data-hint>The line grows every second by <code>rate - before * one</code>, for <code>cold</code> seconds.</div>
<div data-hint>To empty it, divide the line by what is left over: <code>in_line / spare</code>.</div>
</py-cell>

The formula says 770, and the simulation's highest full minute 776. The simulated autoscaler needs a look or two before it has ordered enough.

The second number surprises people. Five GPUs are the *right* number for this rush, and with them the line needs another 13 minutes to disappear. This is why a policy may order more than the steady state needs, and why the queue deserves its voice on the way up.

### If you know when it comes

Many rushes are in the calendar: nine o'clock, the first of the month, a campaign. Then you do not need to react. You raise the floor before it starts. How late can you do that?

<py-cell id="d2-schedule" title="Exercise · the latest minute to order" uses="scale_desk">
<script type="text/x-python" data-part="starter">
def latest_order(cold):
    """The latest minute, from 10 down to 0, at which raising the floor to 5 lets nobody wait longer than 10 s."""
    for minute in range(10, -1, -1):
        def floor(second):
            return 5 if ____ <= second < 2400 else 1      # from this minute until the rush ends
        hour = run(wanted, low=1, high=8, cold=cold, floor=floor)
        if ____:                           # nobody was late
            return minute, round(hour["gpu_minutes"])
    return None                            # the hour is too short to order in time

for cold in (60, 350, 921):
    print(f"cold start {cold:>3} s: order at minute, GPU minutes = {latest_order(cold)}")
</script>
<script type="text/x-python" data-part="solution">
def latest_order(cold):
    """The latest minute, from 10 down to 0, at which raising the floor to 5 lets nobody wait longer than 10 s."""
    for minute in range(10, -1, -1):
        def floor(second):
            return 5 if minute * 60 <= second < 2400 else 1      # from this minute until the rush ends
        hour = run(wanted, low=1, high=8, cold=cold, floor=floor)
        if hour["late"] == 0:              # nobody was late
            return minute, round(hour["gpu_minutes"])
    return None                            # the hour is too short to order in time

for cold in (60, 350, 921):
    print(f"cold start {cold:>3} s: order at minute, GPU minutes = {latest_order(cold)}")
</script>
<script type="text/x-python" data-part="check">
_s = latest_order(350)
assert _s is not None, "You found no minute at all. The floor counts in seconds, so minute 4 begins at second 4 * 60: use minute * 60."
assert _s[0] != 10, "Minute 10 is when the rush begins, so an order then is too late. Two usual causes: the floor counts in seconds, so it needs minute * 60, and the condition must be hour['late'] == 0."
assert _s[0] != 5, "Minute 5 leaves 4 in 100 requests late. The question is that nobody is late: hour['late'] == 0, not the p95."
assert _s == (4, 226), f"Ordered in minute 4, the GPUs are ready 9 minutes and 50 seconds into the hour, just in time. Expected (4, 226). You returned {_s}."
assert latest_order(60)[0] == 9, "With a cold start of one minute, minute 9 is early enough."
assert latest_order(921) is None, "921 seconds are more than the 10 minutes before the rush. The answer is None."
</script>
<div data-hint>The simulation counts seconds. Minute 4 starts at <code>minute * 60</code>.</div>
<div data-hint>The share of requests that waited longer than 10 seconds is <code>hour["late"]</code>. Nobody: <code>== 0</code>.</div>
</py-cell>

226 GPU minutes, nobody waits. The best result on this page comes from a calendar.

Over a whole day the difference is large. Suppose the other 23 hours are quiet. Four GPUs all day are 96 GPU hours. One GPU, plus this scheduled hour, is 23 + 3.8 = 26.8. At $4.39 for an H100 hour, the price that [build or buy](#/l/12-production/build-or-buy) read on 26 December 2026, that is $421 against $118 a day. A schedule covers the rush you expect. The two signals cover the one you do not.

<figure class="hand-note">
<svg viewBox="0 0 460 196" role="img" aria-label="Three ways to survive the start time. Keep GPUs warm: always works, costs every quiet hour. Order ahead: cheap, needs a calendar. Start faster: helps every time, needs engineering.">
  <text x="14" y="32" font-size="19">keep some warm</text>
  <text x="196" y="32" font-size="16" class="soft">always works. costs every quiet hour</text>
  <text x="14" y="82" font-size="19">order ahead</text>
  <text x="196" y="82" font-size="16" class="soft">cheap. needs a calendar</text>
  <text x="14" y="132" font-size="19">start faster</text>
  <text x="196" y="132" font-size="16" class="soft">helps every time. needs work</text>
  <path class="ink hl" d="M12 140 Q70 145 126 139"/>
  <text x="14" y="180" font-size="16" class="soft">most services end up with a bit of each</text>
</svg>
</figure>

### The same policy as configuration

This follows the documentation of KEDA and of vLLM's production stack. **We did not run it.** Check the names against the versions you install.

```yaml
minReplicaCount: 1            # the floor
maxReplicaCount: 8            # the budget
triggers:
- type: prometheus            # trouble: one replica per 5 waiting requests
  metadata:
    query: sum(vllm:num_requests_waiting)
    threshold: "5"
- type: prometheus            # demand: 0.64 requests a second fill one GPU to 80%
  metadata:
    query: sum(rate(vllm:num_incoming_requests_total[1m]))
    threshold: "0.64"
- type: cron                  # the calendar
  metadata:
    timezone: Asia/Kolkata
    start: 45 8 * * 1-5       # 15 minutes before nine
    end: 0 12 * * 1-5
    desiredReplicas: "5"
```

Each Prometheus trigger also needs the address of your Prometheus server. Three details matter:

- **`sum(...)`.** KEDA's page for this trigger notes that a query "must return a vector/scalar single element response". With three replicas, the bare metric name returns three values.
- **0.64 requests a second** is 320 tokens divided by our 500 per answer. If your answers grow longer, this number is wrong and nothing tells you. That is the queue's job.
- **`cooldownPeriod` is not the slow way down.** KEDA's specification says that it "only applies when scaling to 0". The way down from 8 to 5 belongs to the Kubernetes autoscaler and its `stabilizationWindowSeconds`. The vLLM tutorial describes the 360 seconds of its example as a wait "before scaling down after scaling up". Going by KEDA's own page, with a minimum of 1 that setting does nothing.

The cluster also needs a GPU node to put the replica on. That second autoscaler, for machines, comes in [Kubernetes for model servers](#/l/12-production/kubernetes-for-model-servers). Whether to go down to zero is the question of [queues, serverless and always-on](#/l/12-production/queues-serverless-and-always-on).

### A real GPU has no 16 seats

Our GPU answers 16 requests, each at the same speed. A real server differs in two ways.

**Speed falls as the batch grows.** More requests at once give more tokens a second in total, and fewer for each reader. Your limit may be the reader's speed, not the total.

**Memory sets the seats.** The server keeps working notes for every token of every open request, the [[KV cache|kv-cache]]. Long conversations fill it early. vLLM writes that this space can be "insufficient to handle all batched requests". It then throws some out and computes them again later, which "can adversely affect end-to-end latency". So watch `vllm:kv_cache_usage_perc` and `vllm:num_preemptions` too. A server can be full with 6 requests, and the queue shows it while a count of requests does not.

### Giving a GPU back

A replica that you return is still talking to people. Take it out of the router first, let it finish, then stop it. An answer of 20 seconds needs a stop time of more than 20 seconds. The mechanics are in [a containerised API](#/l/12-production/a-containerised-api). Our simulation lets these answers finish and does not count the time.

There is a second loss. A server remembers the beginnings of prompts it has seen. A new replica remembers nothing, so its first minutes are slower than your load test says.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| A higher floor | Nobody waits at the start of a rush | Every quiet hour |
| A lower target share, such as 60% | Room while a new GPU starts | More GPUs all the time |
| A shorter window for going down | A smaller bill after a rush | More cold starts when traffic wobbles |
| A higher maximum | A long line disappears sooner | A bigger bill when a bug or an attack makes the traffic |
| Refusing requests when the line is long | Those you accept are served in time | Some users get a "try again" |

The last row is missing from most designs. If a person leaves after 30 seconds, then most of the 770 are gone when you answer them, and you pay for answers that nobody reads. A limit on the line, with a clear message, is part of autoscaling.

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| Replicas go up and down during a steady rush | The queue is the only signal | Draw replicas and waiting requests in one chart |
| It climbs one replica at a time | The signal has a ceiling: tokens out, utilisation | Ask what the signal reads when demand doubles |
| It orders the maximum on every small jump | A long line during the cold start | Count replicas that are starting. Lower the maximum |
| New replicas are "ready" and answer nothing | The readiness check passes before the model is loaded | Send one real request before you accept traffic |
| It never goes down | The signal is GPU memory, which the server reserves and keeps | Use the queue and the demand |
| Replicas stay "pending" | No GPU free in that zone, or a quota | Look at the events of the pod. Ask for quota before the campaign |
| Costs double after an outage | All clients retry at once, and the retries count as demand | Limit retries, and put a limit on the line |

### Harder exercises

1. Add a limit of 100 to the line in `run`: whoever comes later is refused at once. How many are refused with a floor of 1, and how long do the others wait?
2. Replace the rush by one that grows slowly, from 0.6 to 3 over 20 minutes. Which floor do you need now? Say why the *speed* of the change matters more than its height.
3. Let one GPU in the fleet break in minute 20. How long does each policy need to notice?
4. Take 60 minutes of your own traffic, with tokens per answer, and find the cheapest floor and schedule for it.

### Interview questions

**Which metric would you use to autoscale an LLM server, and why not GPU utilisation?**
Two: demand at the door, in tokens a second, and the waiting requests. Utilisation says that the GPU was active, not how much more it could do. It reads high with one request and with sixteen. The queue alone falls to zero as soon as the size is right, and then takes the GPUs away.

**Your autoscaler reacts within 15 seconds and users still wait four minutes. What do you do?**
The time is in the cold start. Measure its phases: image, weights, compiling. Shorten the largest. Until then keep enough warm replicas for the jump, or raise the floor on a schedule.

**How do you choose the minimum and the maximum?**
The minimum from the largest jump that must be served before a new replica is ready. The maximum from the budget, and from what the parts behind it can bear.

**What happens to a request on a replica that is scaled down?**
It must finish. The replica leaves the router, takes nothing new, and gets a stop time longer than the longest answer.

**When would you not autoscale?**
When the floor that keeps your promise already carries the peak, as in step 4 with a busy day. Then the loop adds risk and saves little. Or when the load is so small that a [host with a price per token](#/l/12-production/build-or-buy) is cheaper than one GPU.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why is the queue alone a bad signal, and why are tokens out alone a bad one?

<div slot="answer">

The queue is zero when the size is right, so the autoscaler returns the GPUs that made it zero. Tokens out can never exceed what the present GPUs can make, so the policy climbs one step per cold start. Use the tokens that come in, together with the queue, and take the larger answer.

</div>
</recall-q>
<recall-q id="r2" answer="770">

3 requests a second arrive, one GPU does 0.8, and a new one needs 350 seconds. How long is the line when it is ready, and what shortens it?

<div slot="answer">

(3 − 0.8) × 350 = 770 requests. A better signal does not help much. More warm GPUs, an earlier order, or a faster start do.

</div>
</recall-q>
<recall-q id="r3">

How does an autoscaler go up and how does it go down, and why the difference?

<div slot="answer">

Up at once. Down only to the highest number asked for in the last five minutes. A GPU returned too early must be ordered again and pays another cold start.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="vllm-stack-keda,gke-llm-autoscaling,kubernetes-hpa,keda-scaledobject-spec,vllm-optimization,feedly-gpu-autoscaling"></res-list>
