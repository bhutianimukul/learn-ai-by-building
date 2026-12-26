---
id: 7-inference/prefill-and-decode
title: Prefill and decode
build: A small GPT that reads a prompt in one pass and then writes token by token. You time both phases, count their work, and find out why a GPU is fast at the first and slow at the second.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["generate-loop", "model-size-and-memory"]
widget: prefill-and-decode
sources:
  - vLLM documentation, Optimization and Tuning | https://docs.vllm.ai/en/latest/configuration/optimization/ | opened 2026-12-26
  - Kwon et al., Efficient Memory Management for LLM Serving with PagedAttention | https://arxiv.org/abs/2309.06180 | 2023
  - Patel et al., Splitwise | https://arxiv.org/abs/2311.18677 | 2023
  - Zhong et al., DistServe | https://arxiv.org/abs/2401.09670 | 2024
  - How to Scale Your Model, How to Think About GPUs | https://jax-ml.github.io/scaling-book/gpus/ | opened 2026-12-26
  - Mistral-7B-v0.1, config.json | https://huggingface.co/mistralai/Mistral-7B-v0.1/blob/main/config.json | opened 2026-12-26
---

You send a long prompt. Nothing happens for a moment. Then the answer comes, piece by piece, at a steady pace.

Those are two phases of the same model, and they behave like two different programs. The first reads your prompt. It is called [[prefill|prefill-phase]]. The second writes the answer. It is called [[decode|decode-phase]]. [Measuring latency](#/l/12-production/measuring-latency) showed you how to measure them from outside. Here you look inside.

### What runs on this page

- **A small GPT in plain Python**: two layers, four heads, letters as tokens. Its weights are random and it was never trained, so it writes nonsense. The work per token is the same as in a trained model of this size.
- **A calculator for a real model on a real GPU**, from published numbers. It gives a best case, not a measurement. We did not run that model.
- **In Go deeper, an optional timer** for a small real model in your browser. We had not run it when this page was written, so we print no results for it.
- Every other printed number comes from a terminal run of the code on this page. Times depend on the machine. Counts do not.

(Another thing is also called [[prefill]]: starting the model's reply yourself. It has nothing to do with this lesson.)

## Predict

A model with 7 billion weights runs alone on a large GPU. It reads a prompt of 1,000 tokens and writes an answer of 200 tokens.

<predict-q id="p-share" kind="choice">

Which part of the model's time goes into the 200 tokens of the answer?

- About a sixth. They are 200 of 1,200 tokens
- About half
- <span data-correct>Nearly all of it</span>

<div slot="reveal">

**Nearly all: 98% in our best-case calculation.** Reading 1,000 tokens takes about 15 ms. Writing 200 takes about 875 ms in all, and all but the first 15 ms is spent on the other 199 tokens. Per token, writing is about 300 times slower than reading.

And the strange part: the arithmetic per token is nearly the same. In Step 3 you find what is not.

</div>
</predict-q>

## Play

The calculator runs Mistral 7B on one NVIDIA H100, for one user. Best case, nothing else on the machine.

1. Drag the prompt from 1,000 to 100 tokens. What happens to the total?
2. Now put it back and halve the answer instead.
3. Press **Twice the arithmetic**. Which phase gets faster? Then try **Twice the memory speed**.

<request-board id="rboard"></request-board>

The player uses your prompt and your answer.

<flow-player flow="read-then-write" input-from="#rboard" title="One pass to read, many to write"></flow-player>

## The idea

### One pass, or many

A **pass** is one run through all layers of the model. It can take many tokens at the same time.

- **Prefill.** All tokens of the prompt are known. So they go through the model together, in **one** pass. At the end there are scores for the next token: the first token of the answer.
- **Decode.** Token 2 of the answer depends on token 1. Token 3 depends on token 2. Nobody can start early. So every further token needs **its own** pass, with one token in it.

In a decode pass only the new token goes in. The model does not read the old ones again, because it kept notes about them. How the notes work is [the next lesson](#/l/7-inference/kv-cache). For now they are a box that gets filled.

<figure class="hand-note">
<svg viewBox="0 0 440 214" role="img" aria-label="Prefill: many tokens go through the model in one pass. Decode: one token per pass, and each pass waits for the one before.">
  <text x="14" y="36" font-size="20">prefill</text>
  <path class="ink" d="M100 18 h20 v22 h-20 z M124 18 h20 v22 h-20 z M148 18 h20 v22 h-20 z M172 18 h20 v22 h-20 z M196 18 h20 v22 h-20 z"/>
  <path class="ink" d="M224 29 L256 29 M247 23 L258 29 L247 35"/>
  <text x="266" y="36" font-size="19">1 pass</text>
  <text x="14" y="98" font-size="20">decode</text>
  <path class="ink" d="M100 80 h20 v22 h-20 z M176 80 h20 v22 h-20 z M252 80 h20 v22 h-20 z"/>
  <path class="ink hl" d="M126 91 L168 91 M159 85 L170 91 L159 97 M202 91 L244 91 M235 85 L246 91 L235 97"/>
  <text x="290" y="98" font-size="19">3 passes</text>
  <text x="14" y="150" font-size="18">each one waits for the one before</text>
  <text x="14" y="184" font-size="17" class="soft">one batch insert, or one trip per row</text>
</svg>
</figure>

If you know databases, you know this shape: one insert with 1,000 rows, or 1,000 inserts with one row each. The rows are the same. The trips are not. The comparison stops here: a slow client can batch its inserts later, a model cannot, because it does not know its next token yet.

### Two numbers for the user

Prefill decides the [[time to first token|time-to-first-token]]. Decode decides the pace after it. So a user who waits long *before* the answer has another problem than one who sees it crawl.

## Code along

Four steps. Loaded: `gpt` (the small model), `forward(gpt, tokens, notes)` (one pass, it returns scores for the next token), `new_cache(gpt)` (empty notes), `best(scores)`, `encode` and `decode` for text.

### Step 1: write with two kinds of passes

The first pass takes the whole prompt. What does every later pass take?

<py-cell id="s1-write" title="Step 1 · read, then write" uses="attention,small_gpt">
<script type="text/x-python" data-part="setup">
gpt = make_gpt()
</script>
<script type="text/x-python" data-part="starter">
def write(prompt, count):
    """Returns the new tokens, and how many tokens went into each pass."""
    notes = new_cache(gpt)
    scores = forward(gpt, prompt, notes)          # prefill: everything at once
    answer, sizes = [best(scores)], [len(prompt)]
    while len(answer) < count:
        feed = ____                               # a list: what the next pass has to read
        scores = forward(gpt, feed, notes)        # decode
        answer.append(best(scores))
        sizes.append(len(feed))
    return answer, sizes

answer, sizes = write(encode("the tired cat slept"), 12)
print("answer:", decode(answer))
print("tokens in each pass:", sizes)
</script>
<script type="text/x-python" data-part="solution">
def write(prompt, count):
    """Returns the new tokens, and how many tokens went into each pass."""
    notes = new_cache(gpt)
    scores = forward(gpt, prompt, notes)          # prefill: everything at once
    answer, sizes = [best(scores)], [len(prompt)]
    while len(answer) < count:
        feed = [answer[-1]]                               # a list: what the next pass has to read
        scores = forward(gpt, feed, notes)        # decode
        answer.append(best(scores))
        sizes.append(len(feed))
    return answer, sizes

answer, sizes = write(encode("the tired cat slept"), 12)
print("answer:", decode(answer))
print("tokens in each pass:", sizes)
</script>
<script type="text/x-python" data-part="check">
_a, _s = write(encode("the cat"), 4)
assert _s != [7, 8, 9, 10], "You feed the whole text again. The notes already hold the prompt: only the newest token is new."
assert _s not in ([7, 1, 2, 3], [7, 2, 3, 4]), "You feed the whole answer each time. All but its last token are in the notes already."
assert _s == [7, 1, 1, 1], f"For a prompt of 7 and 4 new tokens, the passes should read [7, 1, 1, 1] tokens. Yours: {_s}."
_text = encode("the cat")
for _t in _a:
    assert best(forward(gpt, _text)) == _t, "The answer differs from a model that reads the whole text every time. Feed the last token of the answer."
    _text.append(_t)
</script>
<div data-hint>The notes know everything except the token that was chosen a moment ago. <code>forward</code> wants a list.</div>
<div data-hint><code>[answer[-1]]</code></div>
</py-cell>

It prints `,s's'cp,chip`. Nonsense, as promised. The second line is the one to read: `[19, 1, 1, 1, …]`. Twelve new tokens took 12 passes, and the first pass did two jobs: it read the prompt *and* gave the first token.

### Step 2: time both phases

<py-cell id="s2-time" title="Step 2 · two clocks" uses="attention,small_gpt,two_phases">
<script type="text/x-python" data-part="setup">
from time import perf_counter
gpt = make_gpt()
</script>
<script type="text/x-python" data-part="starter">
def timed(prompt, count, run=forward, clock=perf_counter):
    """Seconds until the first token, and the seconds between the tokens after it."""
    notes, gaps = new_cache(gpt), []
    start = clock()
    scores = run(gpt, prompt, notes)
    first = clock() - start
    for _ in range(count - 1):
        before = clock()
        scores = run(gpt, [best(scores)], notes)
        gaps.append(____)
    return first, gaps

for length in (20, 80, 160):
    first, gaps = timed(encode(("the tired cat slept, " * 8)[:length]), 11)
    middle = sorted(gaps)[len(gaps) // 2]
    print(f"prompt {length:3}: first token after {first * 1000:6.1f} ms ({first * 1000 / length:.1f} a token), then one every {middle * 1000:.1f} ms")
</script>
<script type="text/x-python" data-part="solution">
def timed(prompt, count, run=forward, clock=perf_counter):
    """Seconds until the first token, and the seconds between the tokens after it."""
    notes, gaps = new_cache(gpt), []
    start = clock()
    scores = run(gpt, prompt, notes)
    first = clock() - start
    for _ in range(count - 1):
        before = clock()
        scores = run(gpt, [best(scores)], notes)
        gaps.append(clock() - before)
    return first, gaps

for length in (20, 80, 160):
    first, gaps = timed(encode(("the tired cat slept, " * 8)[:length]), 11)
    middle = sorted(gaps)[len(gaps) // 2]
    print(f"prompt {length:3}: first token after {first * 1000:6.1f} ms ({first * 1000 / length:.1f} a token), then one every {middle * 1000:.1f} ms")
</script>
<script type="text/x-python" data-part="check">
_c = FakeClock()
def _run(gpt, tokens, notes):
    _c.tick(0.5 if len(tokens) > 1 else 0.02)
    return [0, 1]
_f, _g = timed([1, 2, 3], 4, run=_run, clock=_c)
assert abs(_f - 0.5) < 1e-9, f"With a test clock the first token takes 0.5 s. You returned {_f}."
assert len(_g) == 3, f"Four tokens have three gaps between them. You returned {len(_g)}."
assert all(abs(x - 0.02) < 1e-9 for x in _g), f"Each later token takes 0.02 s on the test clock. Yours: {[round(x, 2) for x in _g]}. Measure from `before`, not from `start`."
</script>
<div data-hint>The time now, minus the time before this pass.</div>
<div data-hint><code>clock() - before</code></div>
</py-cell>

The first number grows with the prompt. The last one grows far less. In one run on our machine, with a prompt of 160 instead of 20, the first token came 13 times later, and the pace slowed only from 1.1 to 2.3 ms.

But look at the time *a token*. Reading costs about as much per token as writing: 1 to 3 ms in both phases. Where is the factor 300? Plain Python does one multiplication after the other. It gains nothing from having many tokens at once. A GPU does. To see why, count two things.

### Step 3: count the work, count the trips

To run a pass, the GPU must do two things:

1. **The arithmetic.** Every token meets every weight once: about one multiplication (and one addition) per weight and token.
2. **The trip.** The weights lie in the GPU's memory, beside the units that calculate. They do not all fit into those units. So each pass brings **all weights** from memory once, for 1 token or for 1,000.

<py-cell id="s3-count" title="Step 3 · tokens and trips" uses="two_phases">
<script type="text/x-python" data-part="starter">
def phases(prompt, new):
    """(tokens read, trips of the weights) for prefill and for decode."""
    prefill = (prompt, ____)
    decode = (____, ____)
    return prefill, decode

GB = MISTRAL["weights"] * MISTRAL["bytes_per_weight"] / 1e9
print(f"weights: {GB:.2f} GB")
for name, (tokens, trips) in zip(("prefill", "decode"), phases(1000, 200)):
    print(f"{name:8} {tokens * MISTRAL['weights'] / 1e12:5.2f} trillion multiplications, {trips * GB:7,.1f} GB brought from memory")
</script>
<script type="text/x-python" data-part="solution">
def phases(prompt, new):
    """(tokens read, trips of the weights) for prefill and for decode."""
    prefill = (prompt, 1)
    decode = (new - 1, new - 1)
    return prefill, decode

GB = MISTRAL["weights"] * MISTRAL["bytes_per_weight"] / 1e9
print(f"weights: {GB:.2f} GB")
for name, (tokens, trips) in zip(("prefill", "decode"), phases(1000, 200)):
    print(f"{name:8} {tokens * MISTRAL['weights'] / 1e12:5.2f} trillion multiplications, {trips * GB:7,.1f} GB brought from memory")
</script>
<script type="text/x-python" data-part="check">
_p, _d = phases(50, 8)
assert _p == (50, 1), f"Prefill reads all 50 tokens in one pass, so the weights travel once. Yours: {_p}."
assert _d != (8, 8), "The first new token already came out of the prefill pass. How many passes are left for the others?"
assert _d == (7, 7), f"For 8 new tokens, decode has 7 passes with one token each: (7, 7). Yours: {_d}."
</script>
<div data-hint>In Step 1, 12 new tokens gave <code>[19, 1, 1, …]</code>. How many ones were there?</div>
<div data-hint><code>(prompt, 1)</code> and <code>(new - 1, new - 1)</code></div>
</py-cell>

Prefill does **five times more arithmetic** (7.24 against 1.44 trillion multiplications). Decode moves **199 times more data** (2,882 GB against 14.5 GB). Two phases, two different jobs.

### Step 4: which one makes you wait?

Arithmetic and transport happen at the same time. So a pass takes as long as the *slower* of the two. NVIDIA's H100 can do at best 495 trillion multiplications (each with an addition) and bring 3,350 GB from memory, both per second.

<py-cell id="s4-pass" title="Step 4 · the slower one decides" uses="two_phases">
<script type="text/x-python" data-part="starter">
def pass_time(tokens, model=MISTRAL, gpu=H100):
    """Milliseconds for one pass, at best."""
    arithmetic = tokens * model["weights"] / gpu["multiplications"]
    reading = model["weights"] * model["bytes_per_weight"] / gpu["bytes"]
    return 1000 * ____

for tokens in (1, 10, 100, 300, 1000, 8000):
    ms = pass_time(tokens)
    print(f"{tokens:5} tokens in one pass: {ms:6.2f} ms, {ms / tokens:.4f} ms a token")

first, rest = pass_time(1000), 199 * pass_time(1)
print(f"1,000 tokens in, 200 out: {first:.1f} ms + {rest:.1f} ms. Decode is {rest / (first + rest):.0%}")
</script>
<script type="text/x-python" data-part="solution">
def pass_time(tokens, model=MISTRAL, gpu=H100):
    """Milliseconds for one pass, at best."""
    arithmetic = tokens * model["weights"] / gpu["multiplications"]
    reading = model["weights"] * model["bytes_per_weight"] / gpu["bytes"]
    return 1000 * max(arithmetic, reading)

for tokens in (1, 10, 100, 300, 1000, 8000):
    ms = pass_time(tokens)
    print(f"{tokens:5} tokens in one pass: {ms:6.2f} ms, {ms / tokens:.4f} ms a token")

first, rest = pass_time(1000), 199 * pass_time(1)
print(f"1,000 tokens in, 200 out: {first:.1f} ms + {rest:.1f} ms. Decode is {rest / (first + rest):.0%}")
</script>
<script type="text/x-python" data-part="check">
_one, _many = pass_time(1), pass_time(1000)
assert abs(_one - 4.338) > 0.002, "You added the two. They run at the same time, so only the slower one counts."
assert _one > 1, f"One token takes {_one:.3f} ms in your version: that is the arithmetic alone. The weights must still arrive."
assert abs(_one - 4.323) < 0.01 and abs(_many - 14.63) < 0.02, f"One token should take 4.32 ms and 1,000 tokens 14.63 ms. Yours: {_one:.2f} and {_many:.2f}."
</script>
<div data-hint>Two workers start together. When are both finished?</div>
<div data-hint><code>max(arithmetic, reading)</code></div>
</py-cell>

Read the first three lines: 1, 10 and 100 tokens all take **4.32 ms**. The arithmetic for one token needs 0.015 ms. Then the units wait for the weights. From about 295 tokens on, the arithmetic is the slower part, and only then does a longer prompt cost more time.

Engineers have words for this. Prefill is [[compute-bound]]: the arithmetic is the limit. Decode is [[memory-bound]]: the transport is.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="Time of one pass: flat at 4.3 milliseconds up to 295 tokens, then rising.">
  <path class="ink" d="M36 14 L34 140 L284 142"/>
  <path class="ink hl" d="M38 112 L130 111 L262 34"/>
  <text x="44" y="100" font-size="17">4.3 ms</text>
  <text x="112" y="164" font-size="17">295 tokens</text>
  <text x="14" y="186" font-size="16" class="soft">flat: waiting for weights</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: read politely.** Somebody writes the loop so that the prompt also goes in one token at a time. It is simpler: only one kind of pass.

<predict-q id="b1-p" kind="choice">

What changes?

- The answer. The model never sees the whole prompt
- <span data-correct>Not the answer, and hardly the time in our Python. But on the GPU the first token comes about 300 times later</span>
- Nothing at all. The work is the same everywhere

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one kind of pass" uses="attention,small_gpt,two_phases">
<script type="text/x-python" data-part="starter">
from time import perf_counter
gpt = make_gpt()
prompt = encode("the tired cat slept, and the small dog did not.")

start, notes = perf_counter(), new_cache(gpt)
together = forward(gpt, prompt, notes)
middle, notes = perf_counter(), new_cache(gpt)
for token in prompt:
    alone = forward(gpt, [token], notes)
end = perf_counter()

print("same scores:", together == alone)
print(f"our Python:  {1000 * (middle - start):.0f} ms together, {1000 * (end - middle):.0f} ms one by one")
print(f"H100, 1,000 tokens at best: {pass_ms(1000):.1f} ms together, {1000 * pass_ms(1):,.0f} ms one by one")
</script>
</py-cell>

<div slot="why">

**Same scores, to the last digit.** The model may only look back, so token 5 gets the same result whether token 6 is there or not. In Python both ways take about the same time.

On the GPU 14.6 ms become 4,323 ms. Every small pass brings all 14.5 GB again, for one token. This is why reading a prompt must be one large pass, and why no error will tell you when it is not. The answer is right. Only the first token is late.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: buy a faster GPU.** The users say that the answer *crawls*. You can choose between a chip with twice the arithmetic and one with twice the memory speed. The rest is equal.

<predict-q id="b2-p" kind="choice">

With twice the arithmetic, how much faster is 1,000 tokens in, 200 out?

- About twice as fast
- About a third faster
- <span data-correct>Less than 1%</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · twice of what?" uses="two_phases">
<script type="text/x-python" data-part="starter">
chips = {
    "H100 as published":      H100,
    "twice the arithmetic":   {**H100, "multiplications": 2 * H100["multiplications"]},
    "twice the memory speed": {**H100, "bytes": 2 * H100["bytes"]},
}
for name, gpu in chips.items():
    first, rest = request_ms(1000, 200, gpu=gpu)
    print(f"{name:23} first token {first:5.1f} ms, the other 199 {rest:6.1f} ms, total {first + rest:6.1f}")
</script>
</py-cell>

<div slot="why">

**875.0 ms become 867.7.** Twice the arithmetic halves the prefill (14.6 to 7.3 ms) and does nothing for decode. Twice the memory speed halves decode (860.4 to 430.2 ms) and does nothing for the prefill.

So "how fast is this GPU?" has two answers. Ask first which phase hurts. For a crawling answer, look at the memory speed, or at fewer bytes: smaller weights ([quantization](#/l/7-inference/quantization)) make every trip shorter.

</div>
</break-it>

## In real models

**The same split in print.** The vLLM paper names the *prompt phase* and the *autoregressive generation phase*. In the first, all tokens are known, so it "can efficiently use the parallelism inherent in GPUs". In the second, each step waits for the one before, so it "severely underutilizes GPU computation and becomes memory-bound". The Splitwise paper measured both and found "a compute-intensive prompt computation, and a memory-intensive token generation".

**Two targets.** DistServe pairs each phase with one number: time to first token for prefill, time per output token for decode. Serving teams set a limit for each.

**They get in each other's way.** On a shared server one user's long prefill makes other users' answers pause. vLLM therefore cuts long prompts into pieces and mixes them with decode work. Its docs call this *chunked prefill*, "balancing compute-bound (prefill) and memory-bound (decode) operations". You build a small version in Go deeper. Other systems run the two phases on [separate machines](#/l/7-inference/prefill-decode-disaggregation).

**One pass, many users.** Our 4.32 ms pass has room for almost 300 tokens and carries one. Servers fill it with tokens of *other* conversations. That is [continuous batching](#/l/7-inference/continuous-batching), and the reason why "one user alone on a GPU" is the most expensive way to run a model.

<right-now checked="2026-12-26">

**The numbers in the calculator**

- Mistral-7B-v0.1: 7,241,732,096 weights of 16 bits, 32 layers, 4,096 numbers per token. From its Hugging Face page and `config.json`.
- NVIDIA H100 SXM: 3.35 TB/s of memory bandwidth, and 1,979 teraFLOPS for 16-bit numbers "with sparsity", a mode that doubles the number for suitable weights. Without it, the book *How to Scale Your Model* gives 990. A FLOP is one multiplication or one addition, so 990 make 495 trillion pairs. The same book divides 990 by 3.35 and gets our 295.

</right-now>

**What to do with this as an engineer**

1. Measure two numbers, never one "latency". Slow first token: look at prompt length and the queue. Slow pace: look at the model's size, the memory speed and the load.
2. Shortening the answer saves far more time than shortening the prompt. In the calculator, 100 instead of 200 new tokens saves 432 ms. 500 instead of 1,000 prompt tokens saves 7.
3. Tokens are not a unit of time. A dashboard with "tokens per second" that adds input and output tells you nothing about either.

<figure class="hand-note">
<svg viewBox="0 0 440 170" role="img" aria-label="Slow first token: look at the prompt and the queue. Slow pace: look at bytes, memory speed and load.">
  <text x="14" y="36" font-size="20">long wait, then fast</text>
  <path class="ink" d="M206 29 L236 29 M227 23 L238 29 L227 35"/>
  <text x="248" y="36" font-size="19">prompt? queue?</text>
  <text x="14" y="88" font-size="20">quick start, then a crawl</text>
  <path class="ink" d="M236 81 L262 81 M253 75 L264 81 L253 87"/>
  <text x="274" y="88" font-size="19">bytes? memory?</text>
  <path class="ink hl" d="M272 97 Q340 104 406 95"/>
  <text x="14" y="142" font-size="17" class="soft">two complaints, two different machines to buy</text>
</svg>
</figure>

## Go deeper

### Where the simple model stops

`pass_ms` is a floor. A real server needs more time, because our calculator leaves things out:

- **The attention scores.** They need arithmetic that is not a weight (next section).
- **The notes.** Each decode pass also reads the kept notes of all earlier tokens. For long texts they are gigabytes. [The next lesson](#/l/7-inference/kv-cache) counts them.
- **Everything around the pass**: waiting in line, choosing the token, the network.
- **Peak numbers.** No program gets the full 990 or the full 3.35.

Use it to find out *which* limit you hit and *what kind* of change would help. Do not promise a user 4.32 ms.

### When a long prompt gets worse than long

So far, twice the prompt means twice the prefill time. But in attention each token is compared with all earlier ones. How long must the text be before that matters?

For one new token with t tokens to look at, a layer computes t scores and then mixes t values. In all heads together each of these takes `width` multiplications per token looked at. So a token costs `2 × layers × width × t` multiplications for attention, besides one per weight.

<py-cell id="d1-long" title="Exercise · when does attention overtake the weights?" uses="two_phases">
<script type="text/x-python" data-part="starter">
def attention_work(t, model=MISTRAL):
    """Multiplications of one new token that looks at t tokens: scores and mixing, in all layers."""
    return ____

def prefill_work(n, model=MISTRAL):
    """(for the weights, for attention) of a whole prompt. Token 1 looks at 1 token, token n at n."""
    return n * model["weights"], sum(attention_work(t, model) for t in range(1, n + 1))

even = MISTRAL["weights"] / attention_work(1)
print(f"one token costs as much for attention as for the weights when it looks at {even:,.0f} tokens")
for n in (1000, 8000, 32000):
    weights, attention = prefill_work(n)
    print(f"prompt of {n:6,}: attention adds {attention / weights:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def attention_work(t, model=MISTRAL):
    """Multiplications of one new token that looks at t tokens: scores and mixing, in all layers."""
    return 2 * model["layers"] * model["width"] * t

def prefill_work(n, model=MISTRAL):
    """(for the weights, for attention) of a whole prompt. Token 1 looks at 1 token, token n at n."""
    return n * model["weights"], sum(attention_work(t, model) for t in range(1, n + 1))

even = MISTRAL["weights"] / attention_work(1)
print(f"one token costs as much for attention as for the weights when it looks at {even:,.0f} tokens")
for n in (1000, 8000, 32000):
    weights, attention = prefill_work(n)
    print(f"prompt of {n:6,}: attention adds {attention / weights:.0%}")
</script>
<script type="text/x-python" data-part="check">
_toy = {"weights": 100, "layers": 3, "width": 5}
assert attention_work(7, _toy) != 105, "That is the scores only. Mixing the values costs the same again."
assert attention_work(7, _toy) == 210, f"3 layers, width 5, 7 tokens: 2 × 3 × 5 × 7 = 210. Yours: {attention_work(7, _toy)}."
assert prefill_work(2, _toy) == (200, 90), f"A prompt of 2 needs 200 for the weights and 30 + 60 = 90 for attention. Yours: {prefill_work(2, _toy)}."
</script>
<div data-hint>Scores and mixing: two times the same amount. Then all layers.</div>
<div data-hint><code>2 * model["layers"] * model["width"] * t</code></div>
</py-cell>

A thousand tokens: 2% more. Eight thousand: 14%. Thirty-two thousand: 58%. So for short prompts prefill grows in a straight line, and "attention is quadratic" is true but invisible. For very long prompts the part that grows with the square takes over: twice the prompt, more than twice the time.

Those three figures are for a model of this size in which each token looks at all earlier ones. Mistral 7B itself does not: its `config.json` sets a `sliding_window` of 4,096, so a token looks at no more than the last 4,096 tokens, and attention never adds more than 15%.

(We count what the mask allows. A program that computes the hidden half of the scores as well does twice the attention work.)

### Chunked prefill: do not block the others

Forty people are reading their answers as they appear. Then one request with 8,000 tokens arrives. If its prefill is one pass, all forty wait until it is done, 117 ms even at best on our H100. Cut it into chunks, and between two chunks everybody gets a token.

What does the cutting cost? Fill in the function and look at the smallest chunk.

<py-cell id="d2-chunks" title="Exercise · cut the prompt" uses="two_phases">
<script type="text/x-python" data-part="starter">
def chunked(prompt, chunk):
    """(ms for the whole prefill, longest single pass in ms) when at most `chunk` tokens go in a pass."""
    passes = ____                                      # the sizes: chunk, chunk, ..., and what is left
    times = [pass_ms(size) for size in passes]
    return sum(times), max(times)

for chunk in (8000, 2048, 512, 64):
    total, longest = chunked(8000, chunk)
    print(f"chunks of {chunk:5}: prefill {total:6.1f} ms, the others wait {longest:6.1f} ms at a time")
</script>
<script type="text/x-python" data-part="solution">
def chunked(prompt, chunk):
    """(ms for the whole prefill, longest single pass in ms) when at most `chunk` tokens go in a pass."""
    passes = [min(chunk, prompt - start) for start in range(0, prompt, chunk)]                                      # the sizes: chunk, chunk, ..., and what is left
    times = [pass_ms(size) for size in passes]
    return sum(times), max(times)

for chunk in (8000, 2048, 512, 64):
    total, longest = chunked(8000, chunk)
    print(f"chunks of {chunk:5}: prefill {total:6.1f} ms, the others wait {longest:6.1f} ms at a time")
</script>
<script type="text/x-python" data-part="check">
_t, _l = chunked(1000, 600)
assert abs(_t - 2 * pass_ms(600)) > 1e-6, "The last chunk is too large. After 600 tokens only 400 are left."
assert abs(_t - pass_ms(600)) > 1e-6, "The rest is missing: 600 and then 400 tokens."
assert abs(_t - pass_ms(600) - pass_ms(400)) < 1e-6 and abs(_l - pass_ms(600)) < 1e-6, f"1,000 tokens in chunks of 600 are passes of 600 and 400: {pass_ms(600) + pass_ms(400):.2f} ms in all. Yours: {_t:.2f}."
assert abs(chunked(100, 100)[0] - pass_ms(100)) < 1e-6, "A prompt that fits into one chunk needs exactly one pass."
</script>
<div data-hint><code>range(0, prompt, chunk)</code> gives the start of every chunk. How many tokens are left from there?</div>
<div data-hint><code>[min(chunk, prompt - start) for start in range(0, prompt, chunk)]</code></div>
</py-cell>

Chunks of 512 are nearly free in this model: the prefill still takes 117 ms, and nobody waits longer than 7.5 ms at a time. With 64 the prefill needs 540 ms. Each pass brings all weights for only 64 tokens, far below the 295 that would keep the arithmetic busy.

vLLM has this knob. It is called `max_num_batched_tokens`. Smaller values, "e.g., 2048", give a smoother pace, "because there are fewer prefills slowing down decodes". Higher values give a faster first token. Its rule also explains the name of the policy: waiting decode work goes first, and prefill gets the room that is left.

### Time a real model on your machine

Our Python showed no gap between reading and writing. A real runtime should. This timer loads the small story model from [Run a tiny model](#/l/0-start/run-a-tiny-model) (about 23 MB on a first visit) and times passes of 1, 16, 64 and 256 tokens. It takes the middle of five runs for each.

<pass-timer></pass-timer>

Your result depends on your machine. One run on our Mac, without the graphics card (26 December 2026): 6.6 ms for 1 token, 21.9 ms for 16, 63.9 ms for 64 and 233.8 ms for 256. So 256 times the tokens took 35 times as long. Two questions to ask of your own table:

1. Is a pass with 256 tokens 256 times as slow as a pass with 1? If not, prefill gains from the size here as well.
2. From which size on does the time grow in step with the tokens?

(This model reads its whole input in every pass and keeps no notes. That is why the timer measures single passes and not a real decode.)

### Read a latency report backwards

You have a table with prompt length, answer length, time to first token and total. Four patterns cover most cases:

| What you see | Likely phase | First question |
|---|---|---|
| First token slow, grows with the prompt | Prefill | Do the prompts need to be that long? Is the same start sent every time? ([Prompt caching](#/l/12-production/prompt-and-semantic-caching)) |
| First token slow, also for short prompts | Neither. A queue, a cold start, the network | How many requests wait? |
| Pace slow at all hours | Decode, transport of the weights | Smaller model, fewer bits, faster memory |
| Pace fine alone, slow or jerky under load | Decode, sharing with others | Long prefills in between? Too many users per GPU? |

The third row has a hard floor. For one conversation, tokens per second cannot exceed memory speed divided by the size of the weights: 3,350 / 14.48, about 231 for our pair. If a vendor promises more for one user, ask how: fewer bits, several GPUs, or a trick that gives several tokens per pass ([speculative decoding](#/l/7-inference/speculative-decoding)). More on that sum in [GPU basics](#/l/7-inference/gpu-basics).

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Right answer, first token very late | The prompt is fed token by token | Print the number of tokens in each pass |
| The pace gets worse with every token | The whole text is read again in each pass | The sizes should be `[n, 1, 1, …]` |
| "Prefill is as slow as decode" in a benchmark | The benchmark uses prompts of a few tokens | Below about 300 tokens both take one trip |
| Pace looks impossibly good | The first token's time was left out, or input tokens were counted | Count new tokens only, over the time after the first |
| The first measurement is far too slow | Loading and warming up | Throw away the first runs |
| One token too many or too few | The first new token comes from the prefill pass | n new tokens are n passes, n − 1 of them decode |

### Harder exercises

1. Change `bytes_per_weight` to 0.5 (4-bit weights). What happens to decode, and what to the prefill in our calculator? (Decode is four times faster. The prefill does not change: the arithmetic is the same.)
2. Put 100 conversations into one decode pass. What is the time per pass, and what the tokens per second for all together? (Still 4.32 ms, so about 23,130 tokens a second instead of 231.)
3. At which chunk size does chunked prefill begin to cost extra? Derive it from the two published numbers. (990 / 3.35, about 295. The model's size cancels out when each weight has 2 bytes.)
4. A request has 32,000 tokens in and 20 out. Which phase decides now? (Prefill: 468 ms against 82, even without the attention part.)

### Interview questions

**What are prefill and decode?** Prefill reads the whole prompt in one pass and yields the first new token. Decode makes every further token in a pass of its own, because each depends on the one before.

**Why are output tokens slower than input tokens, if the arithmetic is the same?** Each pass must bring all weights from memory. Prefill shares that trip among many tokens, decode pays it for each token. Prefill is limited by arithmetic, decode by memory speed.

**A customer wants the first token faster. Another wants a faster stream. Same fix?** No. First token: shorter or cached prompts, less queueing, more arithmetic. Stream: smaller weights, faster memory, fewer long prefills in between.

**Why not run every prefill in tiny chunks, so that nobody ever waits?** Below a few hundred tokens a pass is limited by the transport of the weights. Then smaller chunks make the prefill longer and the pause no shorter.

**Is prefill time linear in the prompt?** Nearly, for short and medium prompts. The attention part grows with the square and becomes visible with very long ones: for a model of Mistral 7B's size, 14% extra work at 8,000 tokens and 58% at 32,000. Mistral 7B itself looks back at most 4,096 tokens, so its share stays below 15%.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A prompt has 500 tokens, the answer 80. How many passes are there, and how many tokens does each read?

<div slot="answer">

80 passes. The first reads 500 tokens and gives the first new token. The other 79 read one token each.

</div>
</recall-q>
<recall-q id="r2">

Why does a pass with 1 token take as long as a pass with 100?

<div slot="answer">

Both bring all weights from memory once, and that takes longer than the arithmetic for 100 tokens. Only from about 295 tokens on is the arithmetic the slower part (16-bit weights on an H100).

</div>
</recall-q>
<recall-q id="r3">

The answer crawls. Would a chip with twice the arithmetic help?

<div slot="answer">

Hardly. Decode is limited by memory speed. In the lesson the total went from 875.0 to 867.7 ms. Faster memory or fewer bytes per weight help.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="vllm-optimization,scaling-book-gpus,splitwise-paper,distserve-paper"></res-list>
