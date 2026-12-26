---
id: 12-production/build-or-buy
title: Design 3: build or buy, API or self-hosted
build: A break-even calculator between an API and a rented GPU. It uses today's prices and one measured speed, and shows how idle hours, a spare machine, people and a promise of speed move the answer, often to "never".
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["token-pricing", "open-weights"]
widget: build-or-buy
sources:
  - InferenceX (SemiAnalysis), Running gpt-oss-120b on H100 | https://inferencex.semianalysis.com/run/gptoss-120b-on-h100 | runs to 2026-05-17
  - Runpod, Pricing | https://www.runpod.io/pricing | opened 2026-12-26
  - Fireworks, Pricing | https://fireworks.ai/pricing | opened 2026-12-26
  - DeepInfra, gpt-oss-120b | https://deepinfra.com/openai/gpt-oss-120b | opened 2026-12-26
  - Fireworks, Batch inference guide | https://docs.fireworks.ai/guides/batch-inference | opened 2026-12-26
  - DeepInfra, Batch API | https://docs.deepinfra.com/batch/introduction | opened 2026-12-26
  - vLLM, Optimization and tuning | https://docs.vllm.ai/en/latest/configuration/optimization/ | opened 2026-12-26
  - OpenAI, gpt-oss-120b model card | https://huggingface.co/openai/gpt-oss-120b | opened 2026-12-26
---

"We pay per token. Why not rent a GPU and run an open model ourselves?" Sooner or later somebody asks, usually with a big API bill on the screen.

You know this question from databases: managed, or your own server? The arithmetic is similar, with one difference. A GPU is so expensive per hour that its *empty* hours decide the answer.

### What runs on this page

- **Prices are real.** We read them on the sellers' pages on 26 December 2026. They will move, so the calculator takes yours.
- **One speed is measured**, by InferenceX, a public benchmark: the open model gpt-oss-120b per H100 GPU, with 8,000 tokens in and 1,000 out per request. We use that request everywhere.
- **The rest are guesses:** traffic, its peak, a spare machine, hours of people. The page says so each time.

## Predict

An H100 costs $4.39 an hour, so $105.36 a day. Kept busy, it answers 86,141 of our requests a day. An API sells the *same* open model for $0.0018 a request.

<predict-q id="p-load" kind="choice">

How busy must your GPU be, day and night, before it is cheaper than that API?

- About 10% of the time
- About 30%
- <span data-correct>About 70%</span>

<div slot="reveal">

**68%.** $105.36 ÷ $0.0018 = 58,533 requests a day, of 86,141. That is before you pay for a spare machine or a single hour of work.

Most products sleep at night. A service with a normal day does not reach 68%.

</div>
</predict-q>

## Play

1. Press nothing yet. Read the month: renting against four APIs.
2. Make it a dream: busiest hour **same as every hour**, spare GPU **none**, people **$0**. Raise the requests until renting beats "same model, Fireworks".
3. Now set the busiest hour to **2 ×** the average. Look at the chart.
4. Compare with the **large closed model**. Why is that so different?

<rent-desk id="desk"></rent-desk>

The player shows one day of your setting.

<flow-player flow="one-day-of-gpu" input-from="#desk" title="What you use, and what you pay for"></flow-player>

## The idea

**An API bills what you use. A GPU bills the time you have it.** So the question is not "how much traffic do we have?" but "how full can we keep the machine?"

<figure class="hand-note">
<svg viewBox="0 0 470 216" role="img" aria-label="Two pictures of a day. On the left the API bills only the bars of traffic. On the right the rented GPU bills a whole box, with the same bars inside and much empty space above them.">
  <text x="16" y="30" font-size="19">API: pay the bars</text>
  <path class="ink" d="M20 160 L206 160"/>
  <path class="ink" d="M34 158 V148 M54 158 V146 M74 158 V136 M94 158 V108 M114 158 V74 M134 158 V84 M154 158 V118 M174 158 V142 M194 158 V150"/>
  <text x="246" y="30" font-size="19">GPU: pay the box</text>
  <path class="ink hl" d="M250 50 Q350 46 450 51 Q454 104 450 161 Q350 165 250 160 Q246 104 250 50 Z"/>
  <path class="ink" d="M266 158 V148 M286 158 V146 M306 158 V136 M326 158 V108 M346 158 V74 M366 158 V84 M386 158 V118 M406 158 V142 M426 158 V150"/>
  <text x="16" y="194" font-size="16" class="soft">twice the traffic, twice the bill</text>
  <text x="246" y="194" font-size="16" class="soft">an empty hour costs the same</text>
</svg>
</figure>

The share of the machine's capacity at which both cost the same is the [[break-even load|break-even-load]]. Three things decide it:

1. **The API's price for one request.** Against an expensive API it is low. Against a cheap one it can lie above 100%, which means never.
2. **What one GPU can do**, for *your* requests, at the speed *your* users need.
3. **The hours you pay and do not use:** nights, the spare machine, and people who run it.

<predict-q id="p-fair" kind="choice">

A team pays $15,600 a month for a large closed model. It plans a GPU with an open model for about $9,500. What did it leave out of the comparison?

- Nothing. $6,000 a month is saved
- <span data-correct>The same open model, bought through an API</span>
- The electricity of the GPU

<div slot="reveal">

**The third option.** Other companies run the same open model and sell it per token. For this traffic that costs $1,080 a month at one host. If the open model is good enough, most of the saving comes from changing the *model*, and you can have that without a machine.

So there are two separate questions. Is the open model good enough for our task? An eval answers that. And who should run it? This page answers that.

</div>
</predict-q>

## Code along

Prices are pairs: dollars per million tokens in, and out. `WORK` is your traffic, and `RENT` the machine:

```
WORK   requests 20,000 (a day), tokens_in 8,000, tokens_out 1,000, peak 3
RENT   gpu_hour 4.39, tokens_per_second 8,973, spare 1, people 3,200 (dollars a month)
```

### Step 1: one request at an API

<py-cell id="s1-request" title="Step 1 · dollars for one request" uses="rent_desk">
<script type="text/x-python" data-part="starter">
def api_request(price, work):
    price_in, price_out = price                    # dollars per MILLION tokens
    return ____

for name, price in APIS.items():
    one = api_request(price, WORK)
    print(f"{name:22} ${one:.6f} a request   ${one * 20_000 * 30:8,.0f} a month")
</script>
<script type="text/x-python" data-part="solution">
def api_request(price, work):
    price_in, price_out = price                    # dollars per MILLION tokens
    return (work["tokens_in"] * price_in + work["tokens_out"] * price_out) / 1_000_000

for name, price in APIS.items():
    one = api_request(price, WORK)
    print(f"{name:22} ${one:.6f} a request   ${one * 20_000 * 30:8,.0f} a month")
</script>
<script type="text/x-python" data-part="check">
_c = api_request((2, 10), {"tokens_in": 1000, "tokens_out": 200})
assert abs(_c - 4000) > 1, "The prices are per million tokens. Divide by 1,000,000."
assert abs(_c - 0.0144) > 1e-9, "You added the two prices first. Each kind of token has its own price: multiply separately, then add."
assert abs(_c - 0.004) < 1e-12, f"1,000 in at $2 and 200 out at $10 per million are $0.002 + $0.002 = $0.004. Yours: {_c}."
</script>
<div data-hint>Tokens in times the price in, plus tokens out times the price out.</div>
<div data-hint>Then divide by <code>1_000_000</code>.</div>
</py-cell>

Two hosts sell the same open model, and one asks almost four times as much as the other. Between the cheapest and the dearest line lies a factor of 56.

### Step 2: what one GPU can do

The benchmark says: 8,973 tokens per second for the whole GPU, while each user's text arrives at 50 tokens per second. The unit matters. InferenceX prices "total tokens", so **input and output count together**.

<py-cell id="s2-capacity" title="Step 2 · requests a day, never idle" uses="rent_desk">
<script type="text/x-python" data-part="starter">
def full_day(rent, work):
    """Requests that one GPU answers in a day when it is never idle."""
    tokens_a_day = rent["tokens_per_second"] * ____
    return tokens_a_day / ____                     # how many of those tokens does one request use?

day = full_day(RENT, WORK)
print(f"one GPU: {day:,.0f} requests a day for ${RENT['gpu_hour'] * 24:.2f}")
print(f"that is ${RENT['gpu_hour'] * 24 / day:.6f} a request, if it never rests")
</script>
<script type="text/x-python" data-part="solution">
def full_day(rent, work):
    """Requests that one GPU answers in a day when it is never idle."""
    tokens_a_day = rent["tokens_per_second"] * 86_400
    return tokens_a_day / (work["tokens_in"] + work["tokens_out"])

day = full_day(RENT, WORK)
print(f"one GPU: {day:,.0f} requests a day for ${RENT['gpu_hour'] * 24:.2f}")
print(f"that is ${RENT['gpu_hour'] * 24 / day:.6f} a request, if it never rests")
</script>
<script type="text/x-python" data-part="check">
_d = full_day({"tokens_per_second": 1000}, {"tokens_in": 800, "tokens_out": 200})
assert abs(_d - 432_000) > 1, "You divided by the output tokens only. This speed counts input and output together, so one request uses tokens_in + tokens_out."
assert abs(_d - 108_000) > 1, "You divided by the input tokens only. One request uses tokens_in + tokens_out."
assert abs(_d - 3_600) > 1, "That is an hour. A day has 86,400 seconds."
assert abs(_d - 86_400) < 1e-6, f"1,000 tokens a second and 1,000 tokens per request make one request a second, so 86,400 a day. Yours: {_d:,.0f}."
</script>
<div data-hint>A day has 24 × 60 × 60 = 86,400 seconds.</div>
<div data-hint>One request uses <code>work["tokens_in"] + work["tokens_out"]</code> tokens.</div>
</py-cell>

At its best the machine costs $0.0012 a request. That beats one host of the same model ($0.0018), and loses to the other ($0.0005), whose own machines have to earn money too. The host has something you lack: many customers, who are not all asleep at the same time.

### Step 3: machines for the busiest hour

You rent for the busiest hour and pay all day. The [[peak factor|peak-factor]] says how much busier that hour is than the average.

<py-cell id="s3-month" title="Step 3 · machines, and the month" uses="rent_desk">
<script type="text/x-python" data-part="starter">
from math import ceil

def machines(work, rent):
    busiest = ____                                 # requests a day, if every hour were like the busiest one
    return ceil(busiest / full_day(rent, work)) + ____

def rent_month(work, rent):
    return machines(work, rent) * rent["gpu_hour"] * 24 * 30 + rent["people"]

for requests in (5_000, 20_000, 60_000, 200_000):
    work = {**WORK, "requests": requests}
    n = machines(work, RENT)
    print(f"{requests:7,} a day: {n} GPUs, busy {requests / (n * full_day(RENT, work)):4.0%}, "
          f"${rent_month(work, RENT):7,.0f}   Fireworks ${api_month(APIS['same model, Fireworks'], work):7,.0f}")
</script>
<script type="text/x-python" data-part="solution">
from math import ceil

def machines(work, rent):
    busiest = work["requests"] * work["peak"]      # requests a day, if every hour were like the busiest one
    return ceil(busiest / full_day(rent, work)) + rent["spare"]

def rent_month(work, rent):
    return machines(work, rent) * rent["gpu_hour"] * 24 * 30 + rent["people"]

for requests in (5_000, 20_000, 60_000, 200_000):
    work = {**WORK, "requests": requests}
    n = machines(work, RENT)
    print(f"{requests:7,} a day: {n} GPUs, busy {requests / (n * full_day(RENT, work)):4.0%}, "
          f"${rent_month(work, RENT):7,.0f}   Fireworks ${api_month(APIS['same model, Fireworks'], work):7,.0f}")
</script>
<script type="text/x-python" data-part="check">
_w = {"requests": 100_000, "peak": 3, "tokens_in": 800, "tokens_out": 200}
_r = {"tokens_per_second": 1000, "spare": 1, "gpu_hour": 2, "people": 100}
_n = machines(_w, _r)
assert _n != 3, "You planned for the average hour, or forgot the spare one. 100,000 a day with a peak of 3 needs ceil(300,000 / 86,400) = 4 working GPUs, plus 1."
assert _n != 4, "Four GPUs carry the busiest hour. Add rent['spare'], or one failure takes the service down at the worst time."
assert _n == 5, f"300,000 / 86,400 = 3.5, so 4 GPUs work, plus 1 spare: 5. Yours: {_n}."
assert machines({**_w, "requests": 1000}, {**_r, "spare": 0}) == 1, "Without a spare, a small service needs one GPU. Use rent['spare'], not a fixed 1."
</script>
<div data-hint>The average day, times <code>work["peak"]</code>.</div>
<div data-hint>Then add <code>rent["spare"]</code>.</div>
</py-cell>

At 20,000 requests a day you pay $9,522 for two GPUs that work 12% of the time, against $1,080. Growth helps less than you would hope. At 200,000 a day the GPUs are still busy only 29% of the time, because each new machine is also sized for three o'clock in the afternoon.

### Step 4: the break-even

Renting climbs in steps, so try one busy GPU, then two, and so on. For each, compute the bill, and the traffic at which the API costs the same. If these GPUs can answer that traffic, you have found the point.

<py-cell id="s4-break-even" title="Step 4 · from how many requests a day does renting win?" uses="rent_desk">
<script type="text/x-python" data-part="starter">
from math import ceil

def break_even(price, work, rent):
    """The fewest requests a day at which renting costs no more. None when it never does."""
    for busy in range(1, 1001):                                              # GPUs that work, without the spare
        bill = (busy + rent["spare"]) * rent["gpu_hour"] * 24 * 30 + rent["people"]
        needed = ____                                                        # requests A DAY for the same bill at the API
        if needed <= ____:                                                   # what these GPUs can answer, with your peak
            return ceil(needed)
    return None

for name, price in APIS.items():
    dream, real = break_even(price, FLAT, BARE), break_even(price, WORK, RENT)
    print(f"{name:22} dream: {f'{dream:,}' if dream else 'never':7}   for real: {f'{real:,}' if real else 'never'}")
</script>
<script type="text/x-python" data-part="solution">
from math import ceil

def break_even(price, work, rent):
    """The fewest requests a day at which renting costs no more. None when it never does."""
    for busy in range(1, 1001):                                              # GPUs that work, without the spare
        bill = (busy + rent["spare"]) * rent["gpu_hour"] * 24 * 30 + rent["people"]
        needed = bill / (30 * api_request(price, work))
        if needed <= busy * full_day(rent, work) / work["peak"]:
            return ceil(needed)
    return None

for name, price in APIS.items():
    dream, real = break_even(price, FLAT, BARE), break_even(price, WORK, RENT)
    print(f"{name:22} dream: {f'{dream:,}' if dream else 'never':7}   for real: {f'{real:,}' if real else 'never'}")
</script>
<script type="text/x-python" data-part="check">
_large, _fw = APIS["large closed model"], APIS["same model, Fireworks"]
_got = break_even(_large, FLAT, BARE)
assert _got != 121570, "That is requests a month. The bill is for 30 days, so divide by 30 * api_request(price, work)."
assert _got == 4053, f"Without peak, spare and people the large model costs as much as the GPU at 4,053 requests a day. Yours: {_got}. needed = bill / (30 * api_request(price, work))."
assert break_even(_fw, FLAT, BARE) == 58534, f"In the dream, Fireworks and the GPU meet at 58,534 a day. Yours: {break_even(_fw, FLAT, BARE)}."
assert break_even(_fw, WORK, RENT) is None, f"With a peak of 3, a GPU answers only a third of its capacity on average, and then it never beats Fireworks. Yours: {break_even(_fw, WORK, RENT)}. Divide busy * full_day(...) by work['peak']."
assert break_even(_large, WORK, RENT) == 12208, f"For real, the large model is matched at 12,208 a day. Yours: {break_even(_large, WORK, RENT)}."
</script>
<div data-hint>The API costs <code>30 * api_request(price, work)</code> a month for each daily request. How many of those make up the bill?</div>
<div data-hint>Capacity: <code>busy * full_day(rent, work) / work["peak"]</code></div>
</py-cell>

"Dream" means flat traffic, no spare and free people. In real life only one line survives: against the large closed model, from 12,208 requests a day. And you know from above that this line compares two *different models*.

Why never against Fireworks? With a peak of 3 a GPU is at most a third full, at any size. So a request costs at least three times $0.001223, about $0.0037, against $0.0018.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 310 208" role="img" aria-label="Two questions. First: is the open model good enough, asked of an eval. Second: who runs it, asked of the calculator. A large saving often comes from the first alone.">
  <text x="14" y="32" font-size="19">two questions, not one</text>
  <path class="ink hl" d="M12 40 Q90 46 196 39"/>
  <text x="14" y="76" font-size="18">1 which model?</text>
  <text x="34" y="98" font-size="15" class="soft">ask your eval</text>
  <text x="14" y="132" font-size="18">2 who runs it?</text>
  <text x="34" y="154" font-size="15" class="soft">ask this calculator</text>
  <text x="14" y="188" font-size="15" class="soft">$15,600 → $1,080 is question 1 alone</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a promise of speed.** The GPU answers many people at once. At 8,973 tokens per second each of them sees 50 tokens per second. The product owner wants the text twice as fast: 100.

Take the dream again: flat traffic, no spare, nobody to pay. Break-even with Fireworks was at 68% load.

<predict-q id="b1-p" kind="choice">

Where is it at 100 tokens per second for each user?

- Still 68%
- About 80%
- <span data-correct>Nowhere: renting never wins</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the same GPU, faster for each user" uses="rent_desk">
<script type="text/x-python" data-part="starter">
price = APIS["same model, Fireworks"]
for speed, whole_gpu in LADDER.items():            # all five measured by InferenceX
    rent = {**BARE, "tokens_per_second": whole_gpu}
    day = full_day(rent, FLAT)
    point = break_even(price, FLAT, rent)
    print(f"each user {speed:3}/s, whole GPU {whole_gpu:5,}/s: {day:6,.0f} requests a day, ${rent['gpu_hour'] * 24 / day:.5f} each   "
          f"{f'wins from {point / day:.0%} load' if point else 'never wins'}")
</script>
</py-cell>

<div slot="why">

**Never.** To go faster for each person, the GPU must serve fewer at once, and its total falls from 8,973 to 5,863. A request then costs $0.00187 at full load, more than the $0.0018 of the API.

So "a GPU does 9,000 tokens per second" is half a sentence. The other half is the speed each user sees. Ask for both, every time, and for the length of the requests. Then do [your own load test](#/l/12-production/load-testing).

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one word missing.** A colleague copies "8,973 tokens per second" into a slide and takes it for *output* tokens. One request writes 1,000 tokens.

<predict-q id="b2-p" kind="number" answer="9" accept="9">

By which factor is the slide's GPU too good?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a slide with the wrong unit" uses="rent_desk">
<script type="text/x-python" data-part="starter">
right = full_day(RENT, WORK)
slide = RENT["tokens_per_second"] * 86_400 / WORK["tokens_out"]
print(f"right: {right:9,.0f} requests a day, ${105.36 / right:.6f} each")
print(f"slide: {slide:9,.0f} requests a day, ${105.36 / slide:.6f} each   ({slide / right:.0f} times too good)")
print(f"cheapest API for this model: ${api_request(APIS['same model, DeepInfra'], WORK):.6f} each")
</script>
</py-cell>

<div slot="why">

**Nine times.** Input and output are 9,000 tokens, and the slide divides by 1,000. On the slide the GPU beats every API on this page. In truth it loses to the cheapest one even at full load.

Both ways of counting are in use. Your protection is to repeat the source's own price sum. InferenceX lists $0.062 per million tokens at $2.00 an hour. $2.00 ÷ (8,973 × 3,600 ÷ 1,000,000) is $0.062, so you have understood the unit.

</div>
</break-it>

## In real models

What we expect to last:

- **Load decides, and traffic only through load.**
- **Compare the same model first.** Then ask separately whether to change the model.
- **Speed, request length and price belong in one sentence.**
- **A host with many customers fills the nights that you cannot.**
- **The reason to run your own is often not the price.**

<right-now checked="2026-12-26">

**The APIs**, US dollars per million tokens, read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| | Input | Cached input | Output |
|---|---|---|---|
| gpt-oss-120b at DeepInfra | $0.037 | $0.019 | $0.17 |
| gpt-oss-120b at Fireworks, standard | $0.15 | $0.015 | $0.60 |
| GPT-6 Luna, short context | $0.10 | $0.01 | $0.50 |
| Claude Haiku 5.5, prompts up to 100,000 tokens | $0.10 | $0.01 | $0.50 |
| GPT-6.2 Sol, short context, and Claude Sonnet 5.6 | $2.00 | $0.10 | $10.00 |

**One H100 with 80 GB, per hour**, the same day. The same chip, from $2.00 to $8.00. Read what you get for it:

| | Price | What it is |
|---|---|---|
| Together, cluster, preemptible | $2.00 | Can be taken away from you |
| Runpod, H100 PCIe, on demand | $2.89 | Another version of the chip |
| Together, cluster, on demand | $3.99 | |
| Runpod, H100 SXM, on demand | $4.39 | The price used here. An assumption: InferenceX says only "H100", and links to the SXM specification |
| Lambda, H100 SXM, one GPU, on demand | $4.89 | Plus tax |
| Together, dedicated inference | $5.49 | They run the server for you |
| Runpod, serverless | $5.89 | Billed per second while it runs |
| Fireworks, on demand | $8.00 | They run the server for you |

**The speed.** InferenceX, gpt-oss-120b on an H100, served by vLLM with weights in 4 bits, one-turn chat with 8,000 tokens in and 1,000 out, runs from 27 March to 17 May 2026. The best total over all settings was 10,284 tokens per second. Other models, lengths and GPUs give other numbers.

**The model.** OpenAI's card for gpt-oss-120b says that it fits "into a single 80GB GPU", under the Apache 2.0 licence. We did not run it, so this page says nothing about how good its answers are. Your eval has to.

</right-now>

### One company, both answers

A payments company has rules about where its data lives, much routine work, and some hard work. One model for all of it?

<wild-card id="phonepe-open-and-frontier" ask></wild-card>

It did not choose one side, and it does not say how full its machines are. That is the number to ask for.

**What to do with this as an engineer**

1. Take input tokens, output tokens and the busiest hour from your own log.
2. Run your eval on the open model, through somebody's API. It costs an afternoon and no machine.
3. If it passes, compare hosts for that model. Often you can stop here.
4. If a reason to run it yourself remains, load test one rented GPU with your own requests, for a day.
5. Write the decision with its break-even and a date on which you look again.

### Your turn

<design-canvas id="decide" noun="decision" sketch="no" placeholder="Which model question, which hosting question. The numbers you need first. The break-even. The recommendation, what would change it, and when you look again…">

A hospital group sorts 60,000 letters a night, between 22:00 and 6:00. Each has 3,000 tokens in and 200 out. The letters may not leave its own country. Today a large closed model does it, at $2 and $10 per million. The director asks: **"Should we buy GPUs?"**

Write the decision in ten lines.

</design-canvas>

<scoring-guide for="decide">

One point for each "yes".

1. It separates "is an open model good enough?" from "who runs it?", and starts an eval for the first.
2. It computes today's bill: 60,000 × $0.008 = $480 a night, or $14,400 a month.
3. It asks about half-price batches for work that can wait until morning.
4. It treats "may not leave the country" as a hard limit, and asks which hosts can keep it. It does not assume that only own machines can.
5. It sees that this work has no peak: a machine can be full for eight hours, and off for sixteen.
6. It rents before it buys, and measures the speed with real letters.
7. It counts a second machine, or says what happens when one fails at 3:00.
8. It counts people.
9. It says which number would turn the decision around, and when to look again.

**7 to 9:** ready for a review. **Under 5:** start again from the two questions.

</scoring-guide>

## Go deeper

### Turn the question around

You do not know what your GPU will do with your requests. So ask instead: how fast would it *have* to be? That gives your load test a pass mark before you rent anything.

<py-cell id="d1-needed" title="Exercise · the speed your load test must show" uses="rent_desk">
<script type="text/x-python" data-part="starter">
def needed_speed(price, work, gpu_hour, load):
    """Tokens per second, in and out, that one GPU must reach to match this API, if it is busy for `load` of the time."""
    requests_an_hour = ____                                  # how many requests would the API sell for one GPU hour?
    tokens = work["tokens_in"] + work["tokens_out"]
    return requests_an_hour * tokens / 3600 / ____           # it has to do them in its busy time only

for name, price in APIS.items():
    print(f"{name:22} busy 40%: {needed_speed(price, WORK, 4.39, 0.4):7,.0f} tokens a second    busy 100%: {needed_speed(price, WORK, 4.39, 1):7,.0f}")
print("best measured by InferenceX:  10,284")
</script>
<script type="text/x-python" data-part="solution">
def needed_speed(price, work, gpu_hour, load):
    """Tokens per second, in and out, that one GPU must reach to match this API, if it is busy for `load` of the time."""
    requests_an_hour = gpu_hour / api_request(price, work)
    tokens = work["tokens_in"] + work["tokens_out"]
    return requests_an_hour * tokens / 3600 / load

for name, price in APIS.items():
    print(f"{name:22} busy 40%: {needed_speed(price, WORK, 4.39, 0.4):7,.0f} tokens a second    busy 100%: {needed_speed(price, WORK, 4.39, 1):7,.0f}")
print("best measured by InferenceX:  10,284")
</script>
<script type="text/x-python" data-part="check">
_w = {"tokens_in": 800, "tokens_out": 200}
_one = needed_speed((1, 1), _w, 3.6, 1)            # a request costs $0.001, so an hour buys 3,600
assert abs(_one - 1000) < 1e-6, f"A request costs $0.001, so $3.60 buys 3,600 an hour: one a second, 1,000 tokens each. Yours: {_one}. requests_an_hour = gpu_hour / api_request(price, work)."
_half = needed_speed((1, 1), _w, 3.6, 0.5)
assert abs(_half - 500) > 1e-6, "A GPU that is busy half of the time must be FASTER in that time, not slower. Divide by load."
assert abs(_half - 2000) < 1e-6, f"Busy half of the time, it must reach 2,000. Yours: {_half}."
</script>
<div data-hint>How many times does the price of one request fit into the price of one GPU hour?</div>
<div data-hint>Divide by <code>load</code>: less busy time means more speed.</div>
</py-cell>

Against Fireworks, at 40% load, the GPU would need 15,243 tokens per second. The best that InferenceX measured for this model on this chip is 10,284. No test is needed: the plan is dead on paper. Against the large closed model 1,055 is enough, and a slow afternoon of tuning will not matter.

### A night job turns the picture

Work that can wait has no peak. You rent the machine, fill it, and give it back. Load is then close to 100%, and the spare can go too: if a GPU fails, the job ends later.

Suppose 300,000 documents have to be read in one night of 10 hours, each with our usual request.

<py-cell id="d2-night" title="Exercise · rent it, fill it, give it back" uses="rent_desk">
<script type="text/x-python" data-part="starter">
from math import ceil

def night_job(documents, work, rent, hours):
    """(GPU hours of work, GPUs to finish within `hours`, dollars)"""
    gpu_hours = documents / full_day(rent, work) * ____
    gpus = ____
    return gpu_hours, gpus, gpu_hours * rent["gpu_hour"]

gpu_hours, gpus, dollars = night_job(300_000, WORK, RENT, 10)
print(f"rented: {gpu_hours:.1f} GPU hours, {gpus} GPUs for the night, ${dollars:,.0f}")
for name, share in {"same model, DeepInfra": 1, "same model, Fireworks": 1, "small closed model": 0.5, "large closed model": 0.5}.items():
    print(f"{name:22} ${300_000 * api_request(APIS[name], WORK) * share:6,.0f}{'   (batch, half price)' if share < 1 else ''}")
</script>
<script type="text/x-python" data-part="solution">
from math import ceil

def night_job(documents, work, rent, hours):
    """(GPU hours of work, GPUs to finish within `hours`, dollars)"""
    gpu_hours = documents / full_day(rent, work) * 24
    gpus = ceil(gpu_hours / hours)
    return gpu_hours, gpus, gpu_hours * rent["gpu_hour"]

gpu_hours, gpus, dollars = night_job(300_000, WORK, RENT, 10)
print(f"rented: {gpu_hours:.1f} GPU hours, {gpus} GPUs for the night, ${dollars:,.0f}")
for name, share in {"same model, DeepInfra": 1, "same model, Fireworks": 1, "small closed model": 0.5, "large closed model": 0.5}.items():
    print(f"{name:22} ${300_000 * api_request(APIS[name], WORK) * share:6,.0f}{'   (batch, half price)' if share < 1 else ''}")
</script>
<script type="text/x-python" data-part="check">
_h, _g, _d = night_job(full_day(RENT, WORK), WORK, RENT, 10)
assert abs(_h - 1) > 1e-6, "documents / full_day(...) is a number of days. Multiply by 24 for hours."
assert abs(_h - 24) < 1e-6, f"What one GPU does in a full day takes 24 GPU hours. Yours: {_h}."
assert _g == 3, f"24 GPU hours in a night of 10 need 2.4, so 3 GPUs. Yours: {_g}. Round up with ceil."
assert abs(_d - 24 * 4.39) < 1e-6, "The dollars are GPU hours times the price per hour."
</script>
<div data-hint>A day has 24 hours, and <code>full_day</code> is what one GPU does in a day.</div>
<div data-hint><code>ceil(gpu_hours / hours)</code></div>
</py-cell>

$367 for the rented GPUs. That beats Fireworks at its normal price ($540; on 26 December its batch service took no new jobs, and its half-price tiers did not list this model) and is far under the large model ($3,900). Still, the small closed model in a [batch](#/l/12-production/batching-for-cost) costs $195, and the cheapest host $140 at its normal price or $112 in its batch, at 20% off. The sum leaves out the time to start the machines, load the model and find nine free ones tonight, and every hour of a person.

This is the shape of work where renting has its best chance: large, steady, and nobody waiting. Embedding a whole archive once is the classic case.

### What the published speed leaves out

- **Bursts.** A benchmark holds the load constant. Real requests come in clumps, and the queue grows long before the average is full. Plan for well under 100%.
- **Memory for long conversations.** The server keeps working notes for every token of every open request, on the GPU. vLLM's documentation says that there are times when this space "is insufficient to handle all batched requests". Then it throws some out and computes them again later, which "can adversely affect end-to-end latency". The sign in its log is the word "preempted".
- **Repeated beginnings.** If 6,000 of your 8,000 input tokens are always the same, an API may sell them from its [cache](#/l/12-production/prompt-and-semantic-caching). At Fireworks' cached price a request falls from $0.0018 to $0.00099. Your own server can reuse them as well, and gets faster. By how much, your load test must show.
- **The other half of the machine.** A model that is too big for one GPU needs several for *one* copy. "Two GPUs" then means one copy and no spare.

### The people line

We guessed 40 hours a month at $80. What is in it:

| Work | How often |
|---|---|
| New versions of server, drivers and model, each with an eval | Every few weeks |
| Capacity: more machines before the campaign, fewer after | Weekly |
| On call: a GPU disappears at night | Rarely, and at a bad time |
| Security: patches, access, logs with customer text | Always |
| A better open model comes out | Several times a year |

At 20,000 requests a day, $3,200 is three times the whole Fireworks bill. For a small service the people decide alone. An API needs people too: watching limits, [outages](#/l/12-production/fallbacks-and-outages) and [model retirements](#/l/12-production/migrating-to-a-new-model). Count only the difference.

### Reasons that are not the price

| Reason | Ask before you accept it |
|---|---|
| "Data may not leave" | Leave what: the company, the country, the building? Many hosts offer regions and contracts |
| "We need our own fine-tuned model" | Does a host run your weights for you? Dedicated endpoints exist for that |
| "We cannot be retired" | A weights file stays. The hardware, drivers and server around it still age |
| "Latency" | Is the time in the network or in the model? [Measure](#/l/12-production/measuring-latency) first |
| "Rate limits" | Is a higher limit cheaper than a machine? |
| "No connection": a ship, a factory | A real reason. Nothing else works there |

A single true reason can be enough. Then the calculator tells you what it costs, which is a better sentence than "it also saves money".

<figure class="hand-note">
<svg viewBox="0 0 460 206" role="img" aria-label="A ladder of four rungs. One, API per token. Two, the same open model at another host. Three, a dedicated machine that somebody else runs. Four, your own server. Go up only when a reason or a full machine pushes you.">
  <text x="16" y="34" font-size="18">1  a closed model, per token</text>
  <text x="16" y="74" font-size="18">2  an open model, per token</text>
  <text x="16" y="114" font-size="18">3  a whole GPU that a host runs</text>
  <text x="16" y="154" font-size="18">4  your own server on a rented GPU</text>
  <path class="ink" d="M330 154 V28 M330 28 L322 40 M330 28 L338 40"/>
  <path class="ink hl" d="M14 82 Q120 88 246 81"/>
  <text x="350" y="64" font-size="15" class="soft">less to run</text>
  <text x="350" y="136" font-size="15" class="soft">more control</text>
  <text x="16" y="192" font-size="15" class="soft">go down one step at a time, and only when something pushes you</text>
</svg>
</figure>

### Keep the door open

You can postpone this decision cheaply. vLLM offers an "OpenAI-Compatible Server": it understands the same requests as many APIs. So put every model call behind one function or one [gateway](#/l/12-production/a-model-gateway), keep your eval set, and log the tokens. Moving is then a change of address and an eval run. Without these three it is a project.

Avoid long promises. A reserved GPU for a year is cheaper per hour. But both sides move: API prices change, and so do models and chips. If you sign, sign for the traffic you have in the quietest hour, and buy the peaks per token.

### The same model is not always the same

Two hosts of one open model can differ. They may store the weights with fewer bits ([[quantization]]), cut the longest input, or run another version of the chat template. A price of a quarter is a reason to run your eval at *that* host. The name of the model is not enough.

### Common mistakes, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The plan says 90% savings | It compares with a dearer *model* | Add the row "same open model, per token" |
| The GPU is "80% busy" and the bill is high | The tool shows time with *any* work | Compare answered requests with the load test |
| Fine in the test, slow on Monday | Constant load in the test | Replay last Monday's arrival times |
| The numbers in two documents differ nine times | Output tokens, or input and output | Repeat the source's price sum |
| The machine ran all weekend | Nobody owns switching it off | An alarm on idle GPU hours |
| The break-even never comes | It was computed for a price of last year | Put a date on every price |

### Trade-offs

- **Fuller or safer.** At 90% load the GPU is cheap and one burst makes everybody wait. At 40% it is calm and costs double.
- **One big model or two small ones.** Two models on two GPUs have two idle halves.
- **Serverless GPUs** bill only while they run. They cost more per hour ($5.89 against $4.39 here), and the first request waits for the model to load.

### Harder exercises

1. Take one tenth of the output: 8,000 tokens in, 100 out. What happens to the four API prices, and why may you no longer use 8,973?
2. Mix both: a GPU for the steady part, an API for everything above it. With a peak of 3, at which capacity is the bill smallest against the large closed model?
3. Change `RENT` to the serverless price, billed only for busy hours at full speed. Which APIs does it beat? What did you leave out?
4. Add a yearly fall of API prices to `break_even`. How fast may they fall before a 12-month reservation loses?

### Interview questions

**"Should we self-host our LLM?" How do you begin?**
With two questions. Is an open model good enough, which an eval through an API can tell us this week? And if so, who should run it? For the second I need tokens per request, the busiest hour and the reasons beside price. Then I compute the load at which a machine breaks even.

**Why can a host sell an open model for less than your own GPU costs you?**
Load. It has many customers in many time zones, so its machines stay fuller, and it spreads the people over all of them. It may also have cheaper hardware or accept a low margin. I would not build a plan on that lasting.

**The vendor says "10,000 tokens per second per GPU". What do you ask?**
Input and output, or output only? At which speed for each user? How long are the requests? Which model, how many bits, how many GPUs for one copy? Constant load or real arrivals?

**When is self-hosting clearly right?**
When data truly cannot go to a host, when there is no connection, when we run our own weights and no host will, or when we have large steady work that keeps machines full. Then I still plan a spare, an owner and a way back.

**You inherit three GPUs at 10% load. What do you do?**
Find out why they exist. If the reason was price, I test the same model at a host, move the traffic, and give the GPUs back. If the reason was data, I fill them: night jobs, evals, other teams.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why does a service with a normal day rarely beat an API that sells the same open model?

<div slot="answer">

The GPU is sized for the busiest hour and paid for all day. With a peak of three times the average it is at most a third full, and the break-even was at 68%.

</div>
</recall-q>
<recall-q id="r2">

"This GPU does 9,000 tokens per second." Name three things you must know before you may use that number.

<div slot="answer">

Whether input tokens are counted. The speed each user sees at that load. The length of the requests. Also the model, its bits and the number of GPUs per copy.

</div>
</recall-q>
<recall-q id="r3">

A team wants to replace a $15,600 API bill by its own GPUs. Which third option do you put on the table, and which two questions does it separate?

<div slot="answer">

The same open model, bought per token from a host. It separates "is the open model good enough?" (an eval) from "who should run it?" (the calculator).

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="inferencex-gpt-oss-h100,vllm-optimization,gpt-oss-120b-card,anthropic-pricing,openai-pricing"></res-list>
