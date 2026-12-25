---
id: 0-start/sampling
title: Sampling: temperature and top-p
build: The twenty lines that turn a model's scores into one chosen token: softmax, temperature, top-k, top-p and a seeded pick.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["python-comprehensions"]
widget: sampling
sources:
  - Holtzman, Buys, Du, Forbes, Choi, The Curious Case of Neural Text Degeneration (ICLR 2020) | https://arxiv.org/abs/1904.09751 | 2019-04-22
  - Nguyen et al., Turning Up the Heat: Min-p Sampling for Creative and Coherent LLM Outputs (ICLR 2025) | https://arxiv.org/abs/2407.01082 | 2024-07-01
  - Anthropic, API versions | https://platform.claude.com/docs/en/api/versioning | opened 2026-12-25
  - Anthropic, Migrating to API version 2026-10-21 | https://platform.claude.com/docs/en/api/migration-2026-10-21 | opened 2026-12-25
  - Anthropic, Thinking configuration: sampling parameters | https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration | opened 2026-12-25
  - Anthropic, Create a Message (API reference) | https://platform.claude.com/docs/en/api/messages/create | opened 2026-12-25
  - Min-p, Max Exaggeration: A Critical Analysis of Min-p Sampling in Language Models | https://arxiv.org/abs/2506.13681 | 2025-06-16
  - Anthropic, Glossary: Temperature | https://platform.claude.com/docs/en/about-claude/glossary | opened 2026-12-25
  - Anthropic, Claude Opus 5.6 migration guide | https://platform.claude.com/docs/en/models/opus-5-6/migration-guide | opened 2026-12-25
  - Anthropic, Structured outputs | https://platform.claude.com/docs/en/build-with-claude/structured-outputs | opened 2026-12-25
  - OpenAI, Create a model response (API reference) | https://developers.openai.com/api/reference/resources/responses/methods/create | opened 2026-12-25
  - OpenAI, Create a chat completion (API reference) | https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create | opened 2026-12-25
  - OpenAI, GPT-6.2 Astra guide | https://developers.openai.com/api/docs/guides/latest-model/gpt-6.2-astra.md | opened 2026-12-25
  - OpenAI, Reasoning models guide | https://developers.openai.com/api/docs/guides/reasoning | opened 2026-12-25
  - OpenAI, Structured Outputs guide | https://developers.openai.com/api/docs/guides/structured-outputs | opened 2026-12-25
  - Google, Generating content (Gemini API reference) | https://aistudio.google.com/api-reference/generate-content | opened 2026-12-25
  - Google, What's new in Gemini 3.6 Flash and 3.5 Flash-Lite | https://aistudio.google.com/docs/whats-new-gemini-3.6 | opened 2026-12-25
  - Google, What's new in Gemini Carbon | https://aistudio.google.com/docs/whats-new-gemini-4-carbon | opened 2026-12-25
  - Hugging Face, Generation strategies | https://huggingface.co/docs/transformers/generation_strategies | 2026-07-31
  - Hugging Face, transformers generation/configuration_utils.py | https://github.com/huggingface/transformers/blob/main/src/transformers/generation/configuration_utils.py | opened 2026-12-25
  - Hugging Face, transformers generation/utils.py | https://github.com/huggingface/transformers/blob/main/src/transformers/generation/utils.py | 2026-12-20
  - llama.cpp, server README | https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md | 2026-12-24
  - llama.cpp, GBNF guide | https://github.com/ggml-org/llama.cpp/blob/master/grammars/README.md | opened 2026-12-25
  - vLLM, sampling_params.py | https://github.com/vllm-project/vllm/blob/main/vllm/sampling_params.py | 2026-12-12
  - vLLM, Reproducibility | https://docs.vllm.ai/en/latest/usage/reproducibility/ | opened 2026-12-25
  - Karpathy, nanoGPT model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | 2023-06-14
  - Karpathy, llama2.c run.c | https://github.com/karpathy/llama2.c/blob/master/run.c | 2023-11-28
  - Karpathy, The spelled-out intro to language modeling: building makemore | https://www.youtube.com/watch?v=PaCmpygFfXo | 2022-09-07
---

People call a model "creative" or "deterministic" as if that were a property of the model. It is not. A language model only gives a score to every [[token]] it knows (a token is a small piece of text, often one word). About twenty lines of ordinary code, the **[[sampler]]**, turn those scores into one chosen token. Its settings are [[temperature]], [[top-k]], [[top-p]] and [[seed]]. In this lesson you write it.

On the newest flagship models from Anthropic, OpenAI and Google you can no longer set these values. They are still worth learning: every model still picks its tokens this way, open models and your own servers expose every setting, and this code is why one question gets different answers.

## Predict

<predict-q id="p-slider" kind="choice">

A chat app has a slider called **temperature**. You drag it from 1 to 2 and send the same prompt again. What changes inside the model, the neural network that gives the scores?

- It reads your prompt less carefully
- It switches to a looser, more creative version of itself
- It thinks for longer before it answers
- <span data-correct>Nothing. The network gives exactly the same scores as before</span>

<div slot="reveal">

**Nothing.** The network is a fixed function: the same text in gives the same scores out. Temperature is used *after* it has finished: the code that picks a token divides every score by the temperature first. That is all the slider does. Below is a real model with that slider.

</div>
</predict-q>

## Play

This is TinyStories-3M, a small model that has only ever seen short stories for small children. Press **Load the model** (about 23 MB, once). The prompt is the start of a story, because stories are all this model knows.

<model-play id="mp-samp" mode="generate" prompt="Once upon a time, there was a little" controls="temperature,top-k,top-p,seed"></model-play>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 196" role="img" aria-label="A common mistake, crossed out: temperature is how creative the model is. The right version: temperature only reshapes the probabilities the model already gave.">
  <text x="12" y="30" font-size="20">temperature = how</text>
  <text x="12" y="56" font-size="20">creative the model is</text>
  <path class="ink no" d="M6 26 L190 18 M6 52 L222 44"/>
  <text x="236" y="44" font-size="17" class="soft">no</text>
  <path class="ink" d="M40 68 L40 92 M33 84 L40 94 L47 84"/>
  <text x="12" y="122" font-size="20">temperature only reshapes</text>
  <text x="12" y="148" font-size="20">the probabilities the model</text>
  <text x="12" y="174" font-size="20">already gave</text>
  <path class="ink hl" d="M10 183 Q80 190 142 182"/>
</svg>
</figure>

Each bar is the probability of one next token: how likely it is to be picked. `␣` marks a space. Try three things. (Click a slider, and the arrow keys move it one notch.)

1. Drag **Temperature** down to 0.5. The top bar, `␣girl`, grows from about 67% to about 90%. Drag it up to 2: it falls to about 13% and the bars flatten. Put it back to 1.
2. Drag **Top-p** down to 0.9. All bars but three say `cut`: 3 of 50,257 tokens can still be picked. Those three grow, because they are scaled up to make 100% again. Put it back to 1.
3. Press **Generate 20 tokens** twice. You get the same story twice: on our run, about a girl named Amy. The **seed** starts the random number generator, so the same seed gives the same random numbers. Press **New seed** and generate again.

The model did not run again between your drags. The sliders only redid arithmetic on scores it had already given.

Now watch that arithmetic one stage at a time. (Until the model is loaded, the box below uses ten scores copied from it.) Press play. It stops twice to ask you something. Then drag the sliders just above it: try Temperature 2, then 0.

<sample-dials id="sd" from="#mp-samp"></sample-dials>

<flow-player flow="sample-step" input-from="#sd" title="From scores to one token"></flow-player>

## The idea

### Scores in, one token out

The flow's first column was `score`: 18.92 for `␣girl`. That is the model's real output: one raw score for every token, called a [[logit|logits]].

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 300" role="img" aria-label="The model outputs scores. Below a line, ordinary code does four things: divide by the temperature, apply softmax, cut the tail with top-k and top-p, and pick one token with a random number.">
  <path class="ink" d="M60 14 Q54 34 62 52 L160 53 Q170 34 162 14 Q110 8 60 14 Z"/>
  <text x="80" y="41" font-size="22">model</text>
  <text x="182" y="40" font-size="16" class="soft">neural network</text>
  <path class="ink" d="M110 60 L110 78 M103 70 L110 80 L117 70"/>
  <text x="30" y="102" font-size="19">scores: 18.9, 17.8, …</text>
  <path class="ink hl" d="M8 116 L292 116"/>
  <text x="182" y="136" font-size="16" class="soft">ordinary code</text>
  <text x="30" y="158" font-size="19">1. ÷ temperature</text>
  <text x="30" y="186" font-size="19">2. softmax → probabilities</text>
  <text x="30" y="214" font-size="19">3. cut the tail</text>
  <text x="52" y="236" font-size="16" class="soft">top-k, top-p</text>
  <text x="30" y="264" font-size="19">4. roll a number → 1 token</text>
  <path class="ink hl" d="M16 146 Q8 206 16 272"/>
</svg>
</figure>

The sampler turns the scores into one token, in the four stages you just watched. It runs once for every token of an answer: its pick is added to the text, and the model runs again on the longer text.

### Softmax: scores become probabilities

Probabilities must be positive and add up to 1. **[[Softmax|softmax]]** gets there in two moves. Check it by hand on three tokens.

**Move 1: `exp` of every score.** `exp(x)` is 2.718 to the power `x`: `exp(0)` is 1, `exp(1)` is 2.72, `exp(2)` is 7.39. It is always positive, and each extra point of score multiplies it by 2.72.

**Move 2: divide by the total**, so that the results add up to 1.

| Token | Score | `exp(score)` | ÷ total (11.11) |
|---|---|---|---|
| ` girl` | 2 | 7.39 | **0.665** |
| ` boy` | 1 | 2.72 | **0.245** |
| ` dog` | 0 | 1.00 | **0.090** |

<predict-q id="p-shift" kind="choice">

Add 100 to all three scores: 102, 101, 100. What happens to the probability of ` girl`?

- It goes up, because its score is far bigger now
- It goes down, because the others grew too
- <span data-correct>It stays exactly 0.665</span>

<div slot="reveal">

**It stays 0.665.** Adding 100 multiplies every `exp` by the same number, and that number cancels in the division. Softmax only sees the *gaps* between scores. Temperature works by changing the gaps.

</div>
</predict-q>

### Temperature: stretch or shrink the gaps

[[Temperature|temperature]] is one division, done before softmax: `score / T`. With `T = 0.5` the scores 2, 1, 0 become 4, 2, 0: the gaps double and the leader pulls away. With `T = 2` they become 1, 0.5, 0: the gaps halve and the others catch up.

<figure class="hand-note">
<svg viewBox="0 0 440 200" role="img" aria-label="Three small bar charts of the same three tokens. At temperature 0.5 the first bar is tall and the others tiny: sharper. At temperature 1 the bars are as the model gave them. At temperature 2 the bars are closer in height: flatter.">
  <path class="ink" d="M30 140 L30 53 L54 53 L54 140 Z M62 140 L62 128 L86 128 L86 140 Z M94 140 L94 138 L118 138 L118 140 Z"/>
  <path class="ink hl" d="M180 140 L180 73 L204 73 L204 140 Z M212 140 L212 116 L236 116 L236 140 Z M244 140 L244 131 L268 131 L268 140 Z"/>
  <path class="ink" d="M330 140 L330 89 L354 89 L354 140 Z M362 140 L362 109 L386 109 L386 140 Z M394 140 L394 121 L418 121 L418 140 Z"/>
  <path class="ink" d="M20 140 L128 140 M170 140 L278 140 M320 140 L428 140"/>
  <text x="44" y="166" font-size="20">T = 0.5</text>
  <text x="200" y="166" font-size="20">T = 1</text>
  <text x="350" y="166" font-size="20">T = 2</text>
  <text x="44" y="190" font-size="17" class="soft">sharper</text>
  <text x="160" y="190" font-size="17" class="soft">as the model gave</text>
  <text x="352" y="190" font-size="17" class="soft">flatter</text>
  <text x="24" y="30" font-size="19">÷ T, then softmax: same order, new shape</text>
</svg>
</figure>

| Token | `T = 0.5` | `T = 1` | `T = 2` |
|---|---|---|---|
| ` girl` | 0.867 | 0.665 | ? |
| ` boy` | 0.117 | 0.245 | 0.307 |
| ` dog` | 0.016 | 0.090 | 0.186 |

<predict-q id="p-t2" kind="number" answer="0.51" tolerance="0.011">

Fill in the missing cell. At `T = 2` the scores are 1, 0.5 and 0. You need `exp(1)` = 2.72, `exp(0.5)` = 1.65 and `exp(0)` = 1. What is the probability of ` girl`? Give two decimals.

<div slot="reveal">

**0.51.** The total is 2.72 + 1.65 + 1 = 5.37, and 2.72 ÷ 5.37 = 0.506. Along the ` girl` row: 0.867, 0.665, 0.506. The order of the tokens never changes, only the leader's lead.

</div>
</predict-q>

### Top-k and top-p: cut the tail

The real model gives all 50,257 tokens some probability. After our prompt, the 50,247 least likely share about 4%. Each is nearly impossible, but together they win about 4 picks in 100, and a bad pick steers all the text after it. So the sampler cuts the tail off first.

**[[Top-k|top-k]]** keeps the `k` most likely tokens. **[[Top-p|top-p]]**, also called nucleus sampling, adds up the probabilities from the most likely token down and keeps the smallest set that reaches `p`. Either way, the survivors are scaled up to add to 1 again.

<figure class="hand-note">
<svg viewBox="0 0 440 226" role="img" aria-label="Top-p with p equal to 0.9. The probabilities are laid end to end, biggest first: girl 67 percent, boy 22 percent, bird 2.5 percent, then the rest. A line at 0.9 falls inside the bird slice. Girl, boy and bird are kept, because bird is the token that crosses the line. The rest is cut.">
  <text x="20" y="26" font-size="20">top-p = 0.9</text>
  <text x="20" y="52" font-size="18">keep the smallest set that adds up to 0.9</text>
  <path class="ink" d="M20 84 L420 84 L420 120 L20 120 Z M287 84 L287 120 M374 84 L374 120 M384 84 L384 120"/>
  <text x="112" y="109" font-size="20">girl 67%</text>
  <text x="298" y="109" font-size="19">boy 22%</text>
  <path class="ink hl" d="M380 66 L380 138"/>
  <text x="388" y="76" font-size="17">0.9</text>
  <path class="ink no" d="M388 114 L418 90"/>
  <text x="14" y="142" font-size="15" class="soft">0</text>
  <text x="414" y="142" font-size="15" class="soft">1</text>
  <path class="ink" d="M379 170 L379 148 M372 156 L379 146 L386 156"/>
  <text x="420" y="192" font-size="18" text-anchor="end">bird 2.5% crosses the line, so it stays</text>
  <text x="420" y="216" font-size="17" class="soft" text-anchor="end">everything after it is cut: 50,254 tokens</text>
</svg>
</figure>

<predict-q id="p-nucleus" kind="choice">

Now the prompt is `The cat sat on the`. The model is unsure what comes next: its top token has only about 9%. With the same top-p = 0.9, how many tokens are kept?

- 1
- 3, as before
- <span data-correct>About 250</span>

<div slot="reveal">

**About 250.** It takes that many small slices to reach 90%. After `They all lived happily ever` the model is sure: ` after` has about 98%, and top-p 0.9 keeps 1 token. Top-p follows the model, and no fixed `k` can. (To check, type either prompt into the Play box with Top-p at 0.9.)

</div>
</predict-q>

## Code along

Python on this page cannot reach the model in the Play box. So the cells use ten real scores, copied from it on 2026-12-25 for the story prompt: `LOGITS`, with the words in `TOKENS`. They treat these ten as the whole [[vocabulary]], the list of every token the model knows. That leaves out about 4%, so ` girl` is about 70% here and about 67% in the Play box.

Replace each `____` with your code and press **Run**. A check tells you what it saw, and **Hint** gives one hint at a time. Each step's code is carried into the next.

### Step 1: softmax

<catch-up id="python-comprehensions">

In this lesson: `[e / total for e in exps]` is "a new list with `e / total` for every `e` in `exps`". Every function below is built from lines like it.

</catch-up>

`show` is supplied. It prints one bar for each token, biggest first.

<py-cell id="s1-softmax" title="Step 1 · softmax" uses="little_logits">
<script type="text/x-python" data-part="starter">
import math

def softmax(scores):
    exps = [____ for s in scores]          # move 1: exp of every score
    total = sum(exps)
    return [____ for e in exps]            # move 2: divide by the total

print([round(p, 3) for p in softmax([2.0, 1.0, 0.0])])    # the hand example
show(softmax(LOGITS))
</script>
<script type="text/x-python" data-part="solution">
import math

def softmax(scores):
    exps = [math.exp(s) for s in scores]   # move 1: exp of every score
    total = sum(exps)
    return [e / total for e in exps]       # move 2: divide by the total

print([round(p, 3) for p in softmax([2.0, 1.0, 0.0])])    # the hand example
show(softmax(LOGITS))
</script>
<script type="text/x-python" data-part="check">
_got = softmax([2.0, 1.0, 0.0])
assert isinstance(_got, list) and len(_got) == 3, f"softmax should return a list with one probability per score. For three scores you returned {_got!r}."
assert all(isinstance(_x, (int, float)) for _x in _got), f"Every item should be a number. You returned {_got!r}."
assert not (abs(_got[0] - 2 / 3) < 1e-6 and abs(_got[2]) < 1e-6), f"You returned {[round(_x, 3) for _x in _got]}. That is each raw score divided by the total of the raw scores, so the score 0 got probability 0. Take math.exp(s) of every score first."
assert abs(sum(_got) - 1) < 1e-9, f"Probabilities must add up to 1. Yours add up to {sum(_got):.3f}: {[round(_x, 3) for _x in _got]}. Divide every e by total, the sum of all the exps."
assert all(abs(_a - _b) < 1e-3 for _a, _b in zip(_got, [0.665, 0.245, 0.090])), f"softmax([2, 1, 0]) should be about [0.665, 0.245, 0.09]. You returned {[round(_x, 3) for _x in _got]}. Move 1 is math.exp(s). Move 2 is e / total."
_same = softmax([102.0, 101.0, 100.0])
assert all(abs(_a - _b) < 1e-9 for _a, _b in zip(_got, _same)), f"Adding 100 to every score must not change the result. softmax([102, 101, 100]) gave {[round(_x, 3) for _x in _same]}."
assert softmax([-3.0, -3.0]) == [0.5, 0.5], f"Two equal scores should get 0.5 each, even when they are negative. You returned {softmax([-3.0, -3.0])!r}."
</script>
<div data-hint>Python's <code>exp</code> lives in the <code>math</code> module: <code>math.exp(s)</code>.</div>
<div data-hint>Each probability is one exp divided by the sum of all of them: <code>e / total</code>.</div>
</py-cell>

The first line is your hand table. In the bars, ` girl` has about 70%.

### Step 2: temperature

<py-cell id="s2-temperature" title="Step 2 · with_temperature" uses="little_logits" needs="s1-softmax">
<script type="text/x-python" data-part="starter">
def with_temperature(scores, temperature):
    return [____ for s in scores]          # every score, divided by the temperature

for t in [0.5, 1.0, 2.0]:
    probs = softmax(with_temperature([2.0, 1.0, 0.0], t))
    print("T =", t, [round(p, 3) for p in probs])
show(softmax(with_temperature(LOGITS, 2.0)))    # then try 0.1
</script>
<script type="text/x-python" data-part="solution">
def with_temperature(scores, temperature):
    return [s / temperature for s in scores]   # every score, divided by the temperature

for t in [0.5, 1.0, 2.0]:
    probs = softmax(with_temperature([2.0, 1.0, 0.0], t))
    print("T =", t, [round(p, 3) for p in probs])
show(softmax(with_temperature(LOGITS, 2.0)))    # then try 0.1
</script>
<script type="text/x-python" data-part="check">
_got = with_temperature([2.0, 1.0, 0.0], 0.5)
assert isinstance(_got, list) and len(_got) == 3, f"with_temperature should return a list with one score per input score. You returned {_got!r}."
assert _got != [1.0, 0.5, 0.0], "You returned [1.0, 0.5, 0.0] for temperature 0.5. That is each score times the temperature. Divide instead: s / temperature. A temperature below 1 must make the gaps bigger."
assert _got != [2.0, 1.0, 0.0], "The scores came back unchanged. Divide each one by the temperature: s / temperature."
assert _got == [4.0, 2.0, 0.0], f"with_temperature([2, 1, 0], 0.5) should be [4.0, 2.0, 0.0]: each score divided by 0.5. You returned {_got!r}. The gap is s / temperature."
assert with_temperature([2.0, 1.0, 0.0], 2.0) == [1.0, 0.5, 0.0], f"with_temperature([2, 1, 0], 2) should be [1.0, 0.5, 0.0]. You returned {with_temperature([2.0, 1.0, 0.0], 2.0)!r}."
_p = softmax(with_temperature([2.0, 1.0, 0.0], 2.0))
assert abs(_p[0] - 0.506) < 1e-3, f"At temperature 2 the first token should get about 0.506, the number you worked out by hand. It got {_p[0]:.3f}."
</script>
<div data-hint>One score, divided by the temperature: <code>s / temperature</code>.</div>
</py-cell>

The three rows are the columns of the table, including your 0.506. Now change `2.0` in the last line to `0.1` and run again: ` girl` has 100.0%.

As `T` nears 0 the leader takes everything. That limit is [[greedy picking|greedy-decoding]]: always take the top token. Code cannot divide by 0, so it treats `T = 0` as "take the top token and draw no random number".

### Step 3: the two cuts

`top_k` is written out. Read it, then finish `top_p`: the same shape, but it stops by the running sum, not by a count. You write the test that stops the loop.

<py-cell id="s3-cut" title="Step 3 · top_k and top_p" uses="little_logits" needs="s1-softmax,s2-temperature" trace>
<script type="text/x-python" data-part="starter">
def top_k(probs, k):
    order = sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)   # positions, most likely first
    keep = order[:k]                       # the positions of the k biggest
    total = sum(probs[i] for i in keep)
    # A kept token is scaled up, so that the kept ones add up to 1. A cut token gets 0.
    return [probs[i] / total if i in keep else 0.0 for i in range(len(probs))]

def top_p(probs, p):
    order = sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)
    keep = []
    running = 0.0                          # the sum of what is kept so far
    for i in order:
        keep.append(i)
        running += probs[i]                # add this token's probability
        if ____:                           # stop as soon as the kept set adds up to at least p
            break
    return [probs[i] / running if i in keep else 0.0 for i in range(len(probs))]

print([round(q, 3) for q in top_p([0.2, 0.5, 0.3], 0.7)])
print("top-k 3:")
show(top_k(softmax(LOGITS), 3))
print("top-p 0.9:")
show(top_p(softmax(LOGITS), 0.9))
</script>
<script type="text/x-python" data-part="solution">
def top_k(probs, k):
    order = sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)   # positions, most likely first
    keep = order[:k]                       # the positions of the k biggest
    total = sum(probs[i] for i in keep)
    # A kept token is scaled up, so that the kept ones add up to 1. A cut token gets 0.
    return [probs[i] / total if i in keep else 0.0 for i in range(len(probs))]

def top_p(probs, p):
    order = sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)
    keep = []
    running = 0.0                          # the sum of what is kept so far
    for i in order:
        keep.append(i)
        running += probs[i]                # add this token's probability
        if running >= p:                   # stop as soon as the kept set adds up to at least p
            break
    return [probs[i] / running if i in keep else 0.0 for i in range(len(probs))]

print([round(q, 3) for q in top_p([0.2, 0.5, 0.3], 0.7)])
print("top-k 3:")
show(top_k(softmax(LOGITS), 3))
print("top-p 0.9:")
show(top_p(softmax(LOGITS), 0.9))
</script>
<script type="text/x-python" data-part="check">
_k = top_k([0.2, 0.5, 0.3], 2)
assert isinstance(_k, list) and len(_k) == 3 and _k[0] == 0 and abs(_k[1] - 0.625) < 1e-9 and abs(_k[2] - 0.375) < 1e-9, f"top_k was given complete: top_k([0.2, 0.5, 0.3], 2) should be [0.0, 0.625, 0.375]. Yours returned {_k!r}. Press Reset to get the given top_k back, then fill in top_p again."
_got = top_p([0.2, 0.5, 0.3], 0.7)
assert isinstance(_got, list) and len(_got) == 3, f"top_p should return a list as long as the one it was given. You returned {_got!r}."
_kept = sum(1 for _x in _got if _x > 0)
assert abs(sum(_got) - 1) < 1e-6, f"You returned {[round(_x, 3) for _x in _got]}, which does not add up to 1. The lines around the gap were given: running += probs[i] before it, and the return line after the loop. Press Reset to get them back."
assert _kept != 1, f"You returned {_got!r}: only the top token was kept. 0.5 alone is below 0.7, so the loop must go on. Stop when the running sum has reached p: running >= p."
assert _kept != 3, f"You returned {[round(_x, 3) for _x in _got]}: all three tokens were kept, so the loop never stopped early. 0.5 + 0.3 = 0.8 already reaches 0.7. Stop when the running sum has reached p: running >= p."
assert abs(_got[1] - 0.625) < 1e-9 and abs(_got[2] - 0.375) < 1e-9 and _got[0] == 0, f"top_p([0.2, 0.5, 0.3], 0.7) should be [0.0, 0.625, 0.375]: the two biggest reach 0.8, then each is divided by 0.8. You returned {_got!r}."
assert top_p([0.2, 0.5, 0.3], 0.4) == [0.0, 1.0, 0.0], f"With p = 0.4 the top token alone (0.5) is enough, so only it is kept. You returned {[round(_x, 3) for _x in top_p([0.2, 0.5, 0.3], 0.4)]}. Compare running with p, not with a fixed number."
assert top_p([0.2, 0.5, 0.3], 0.5) == [0.0, 1.0, 0.0], f"With p = 0.5 the top token (0.5) reaches p exactly, so it alone is kept. You returned {[round(_x, 3) for _x in top_p([0.2, 0.5, 0.3], 0.5)]}. The test is running >= p, not running > p."
assert sum(1 for _x in top_p([0.2, 0.5, 0.3], 0.9) if _x > 0) == 3, "With p = 0.9, the first two tokens only reach 0.8, so the third must be kept too."
</script>
<div data-hint><code>running</code> is the sum of the kept probabilities so far. Compare it with <code>p</code>.</div>
<div data-hint>The loop stops as soon as the running sum reaches the threshold: <code>running >= p</code>.</div>
</py-cell>

Top-k 3 leaves three tokens. Top-p 0.9 leaves two: ` girl` and ` boy` hold 92.5% of this list. (The Play box kept three: there the unseen tail takes 4%, and the two reach only 88.5%.) **Step through** replays the first call line by line: `running` goes 0.0, 0.5, 0.8.

### Step 4: the sampler

The whole pipeline, ending with the pick: lay the surviving probabilities end to end on a bar from 0 to 1, draw a random number `r`, and take the token whose slice it lands in. That walk is given. You write the three lines that call your functions. `count_picks` is supplied: it runs your `sample` 1,000 times on the random numbers of seed 1 and counts the winners.

<py-cell id="s4-sample" title="Step 4 · sample" uses="little_logits" needs="s1-softmax,s2-temperature,s3-cut" saves="sampler">
<script type="text/x-python" data-part="setup">
import random as _random

def count_picks(temperature=1.0, k=0, p=1.0, seed=1):
    """Runs sample 1,000 times with a seeded generator. Returns how often each token won, biggest first."""
    rng = _random.Random(seed)
    counts = {}
    for _ in range(1000):
        token = TOKENS[sample(LOGITS, temperature, k, p, rng)]
        counts[token] = counts.get(token, 0) + 1
    return dict(sorted(counts.items(), key=lambda item: -item[1]))
</script>
<script type="text/x-python" data-part="starter">
import random

def sample(scores, temperature=1.0, k=0, p=1.0, rng=random):
    if temperature == 0:
        return scores.index(max(scores))   # greedy: the top score wins, and no random number is drawn
    probs = ____                           # 1 and 2: temperature, then softmax
    if k > 0:
        probs = ____                       # 3a: keep the k biggest
    if p < 1:
        probs = ____                       # 3b: keep the smallest set that reaches p
    r = rng.random()                       # 4: one random number, 0 <= r < 1
    for i, q in enumerate(probs):          #    walk along the bar, in list order, until r is used up
        r -= q
        if r < 0:
            return i                       # the position of the chosen token
    return i

print("T = 1          ", count_picks())
print("T = 1, p = 0.9 ", count_picks(p=0.9))
print("T = 2          ", count_picks(temperature=2.0))
print("T = 0          ", count_picks(temperature=0))
</script>
<script type="text/x-python" data-part="solution">
import random

def sample(scores, temperature=1.0, k=0, p=1.0, rng=random):
    if temperature == 0:
        return scores.index(max(scores))   # greedy: the top score wins, and no random number is drawn
    probs = softmax(with_temperature(scores, temperature))   # 1 and 2: temperature, then softmax
    if k > 0:
        probs = top_k(probs, k)            # 3a: keep the k biggest
    if p < 1:
        probs = top_p(probs, p)            # 3b: keep the smallest set that reaches p
    r = rng.random()                       # 4: one random number, 0 <= r < 1
    for i, q in enumerate(probs):          #    walk along the bar, in list order, until r is used up
        r -= q
        if r < 0:
            return i                       # the position of the chosen token
    return i

print("T = 1          ", count_picks())
print("T = 1, p = 0.9 ", count_picks(p=0.9))
print("T = 2          ", count_picks(temperature=2.0))
print("T = 0          ", count_picks(temperature=0))
</script>
<script type="text/x-python" data-part="check">
class _Fixed:
    def __init__(self, r):
        self.r = r
    def random(self):
        return self.r

class _NoDice:
    def random(self):
        raise AssertionError("At temperature 0 the sampler must not draw a random number. Keep the first two lines of sample as they were.")

_s = [2.0, 1.0, 0.0]
assert sample(LOGITS, temperature=0, rng=_NoDice()) == 7, "At temperature 0, sample(LOGITS) should return 7, the position of 'girl', the highest score."
_a = sample(_s, rng=_Fixed(0.93))
assert isinstance(_a, int), f"sample should return the position of the chosen token, a whole number. You returned {_a!r}. Did the first gap get softmax(with_temperature(scores, temperature))?"
assert _a == 2, f"With scores [2, 1, 0], temperature 1 and r = 0.93, the bar is 0.665 | 0.245 | 0.090, so r lands in the third slice: position 2. You returned {_a}. The first gap should be softmax(with_temperature(scores, temperature)). Without softmax the numbers are not probabilities."
_b = sample(_s, temperature=0.5, rng=_Fixed(0.93))
assert _b == 1, f"At temperature 0.5 the bar is 0.867 | 0.117 | 0.016, so r = 0.93 lands in the second slice: position 1. You returned {_b}. Is the temperature applied to the scores, before softmax? The first gap should be softmax(with_temperature(scores, temperature))."
_c = sample(_s, k=1, rng=_Fixed(0.93))
assert _c == 0, f"With k = 1 only the top token is left, so the answer is position 0 whatever r is. You returned {_c}. The second gap should be top_k(probs, k)."
_c2 = sample(_s, k=2, rng=_Fixed(0.70))
assert _c2 == 0, f"With k = 2 the bar is 0.731 | 0.269, so r = 0.70 lands in the first slice: position 0. You returned {_c2}. Did top_k get probs, the probabilities? The raw scores are not probabilities yet. The second gap should be top_k(probs, k)."
_d = sample(_s, p=0.9, rng=_Fixed(0.93))
assert _d == 1, f"With p = 0.9 the first two tokens are kept (0.665 + 0.245 = 0.91) and rescaled to 0.731 | 0.269, so r = 0.93 lands on position 1. You returned {_d}. The third gap should be top_p(probs, p)."
assert sample(_s, k=2, p=0.5, rng=_Fixed(0.99)) == 0, "With k = 2 and p = 0.5 together, only the top token survives, so the answer is position 0. Both cuts should run when both are set."
_x = random.Random(5)
_y = random.Random(5)
assert [sample(LOGITS, rng=_x) for _ in range(30)] == [sample(LOGITS, rng=_y) for _ in range(30)], "Two generators with the same seed must give the same 30 picks."
</script>
<div data-hint>Step 2 gave you <code>with_temperature(scores, temperature)</code> and step 1 gave you <code>softmax</code>. Put the first inside the second.</div>
<div data-hint>The other two gaps call the functions from step 3 on <code>probs</code>: <code>top_k(probs, k)</code> and <code>top_p(probs, p)</code>.</div>
</py-cell>

At `T = 1`, ` girl` wins 721 times in 1,000 and all ten tokens turn up. With `p = 0.9` only two ever win. At `T = 2`, ` girl` falls to 424. At `T = 0` it wins all 1,000. Run it again: the counts are identical, because the seed is.

Your walk is a weighted random load balancer: the model sets the weights and the sampler picks a backend. The comparison stops at feedback: here every pick is added to the text and the model runs again, so one unlucky pick changes all the weights that follow.

(The flow laid the tokens most likely first. Your walk takes them in list order: the chances are the same, but the same `r` can land on another token.)

## Break it

<break-it id="b1">

**Experiment 1: turn it up.** The box below starts at temperature 2. (Press **Load the model** if it shows that button.) Before you generate, look at its bars: ` girl` is down to about 13%.

<predict-q id="b1-p" kind="choice">

What will the model write at temperature 2?

- A more imaginative story
- The same story, told with rarer words
- <span data-correct>Words that barely connect to each other</span>
- Nothing: 2 is outside the allowed range

</predict-q>

Now press **Generate 20 tokens**.

<model-play id="mp-b1" mode="generate" prompt="Once upon a time, there was a little" controls="temperature,top-k,top-p,seed" temperature="2"></model-play>

<div slot="why">

On our run, with seed 42: `Once upon a time, there was a little snail. Thin remains the distant texture holes company-made Benepine hills that?". Any ominous, Child`.

The ten bars you saw hold only about 32% together. The rest went to the tail: tens of thousands of tokens that the model rated nearly impossible, all lifted at once when every gap was halved. A high temperature does not ask the model for better ideas. It makes the sampler ignore more of what the model said.

Keep temperature at 2, set **Top-k** to 40 and generate. On our run: `...a little duckling when all of his friends called he would be. She wanted to see his mommy in`. Odd, but every word belongs in a story again. Hence the usual pair: temperature for variety, and a cut to keep it plausible.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the same seed, a different prompt.** In the Play box, seed 42 at temperature 1 wrote the story about Amy. The box below has the same seed and the same temperature. One word of its prompt is different: `big` in place of `little`.

<predict-q id="b2-p" kind="choice">

What will it write?

- The same story about Amy, with `big` in it
- The same first words, then it drifts away
- <span data-correct>A different story from the first new token on</span>

</predict-q>

<model-play id="mp-b2" mode="generate" prompt="Once upon a time, there was a big" controls="temperature,seed"></model-play>

<div slot="why">

On our run, `...a little girl named Amy. She was very eager to explore the park with her mom.` became `...a big boat. It was very high and could catch far away animals.`

A seed fixes the dice, not the text. Seed 42 makes the first random number about 0.60 for both prompts. After `little`, the slice of ` girl` runs from 0 to 0.67, so 0.60 lands on it. After `big` the slices are different, and 0.60 lands on ` boat`, a token with under 1%.

So a seed repeats a run only when everything else is identical: the prompt, the settings, the model and the arithmetic. The last one is where "temperature 0 means deterministic" fails on hosted models, the ones you reach through a company's API. Read on.

</div>
</break-it>

## In real models

Every stack that runs a language model has the pipeline you just built. The names of the settings are nearly the same everywhere. What lasts:

- **The sampler is separate from the model.** The same model file with different sampler settings behaves like a different product. "This model is creative" is a statement about a prompt and a sampler setting, not about the model.
- **Temperature 0 means greedy. It does not mean identical.** Greedy picking removes the dice, but the scores still come from millions of multiplications in limited precision. Different hardware, or other requests sharing the machine, can change the last digit of a score. When two tokens are nearly tied, that is enough to flip the pick, and after one flipped pick the rest of the text differs. Anthropic's documentation says so in writing (see the box).
- **The order of the stages is a choice, and stacks choose differently.** Hugging Face applies temperature first, then top-k, then top-p. llama.cpp's default order ends with temperature. The same three numbers give different text in the two. You measure this in Go deeper.
- **The dials are moving out of reach.** On the newest hosted models you often cannot set temperature at all. The sampler still runs, with settings the vendor chose. <claim-tag kind="inferred"></claim-tag> What you control is the prompt, the output format, and how many times you ask.

### Two runs, two programs

Ask a hosted model to write a function, twice, with the same request. You can get two different programs. Trace where the difference enters:

1. The same tokens go in, so the model gives the same scores for the first token of the answer, up to the last digit.
2. The sampler draws a random number. You could not set the seed, so the two runs draw different numbers. Most of the time both land on the same likely token.
3. At some position two reasonable tokens share the probability, say `for` and `return`, or two names for a variable. The runs land in different slices.
4. That token is appended and fed back. From here the two runs send the model different text, so every later score differs. The difference grows from one token to a different program.

The model did not "change its mind". One draw differed. If the program matters, run it several times, test every version, and keep the one that passes.

<right-now checked="2026-12-25">

**Anthropic (Claude API)**

- In API version `2026-10-21`: "The `temperature`, `top_p`, and `top_k` request parameters are removed. A request that sends any of them returns a 400 error on every model." <claim-tag kind="documented"></claim-tag>
- Without them, "a request samples with their defaults, including a `temperature` of 1.0". For a request that lowered temperature for more consistent output: "No other setting replaces it." <claim-tag kind="documented"></claim-tag>
- On the older version `2023-06-01`, Claude 4.7 and later models accept only `temperature` 1 and `top_p` 0.99, and no `top_k`. Four older models (Opus 4.6, Sonnet 4.6, Opus 4.5, Haiku 4.5), with thinking off (thinking is Anthropic's name for a reasoning mode), accept `temperature` 0 to 1, `top_p` 0 to 1 and `top_k` 0 or more. Sending both `temperature` and `top_p` "returns a 400 error on every model in the table". <claim-tag kind="documented"></claim-tag>
- The Messages reference lists no seed. <claim-tag kind="documented"></claim-tag>
- On repeatability: "Even with temperature set to 0, the results will not be fully deterministic, and identical inputs might produce different outputs across API calls." <claim-tag kind="documented"></claim-tag>
- Why the parameters were removed is not explained. The advice given is to "use prompting to guide the model’s behavior". <claim-tag kind="not-public"></claim-tag>

**OpenAI (Responses API)**

- `temperature`: "between 0 and 2", default 1. `top_p`: 0 to 1, default 1. "We generally recommend altering this or `top_p` but not both." The reference lists no `top_k`. <claim-tag kind="documented"></claim-tag>
- With reasoning on (a mode in which the model works through a problem before it answers), the dials are restricted: "omit `temperature` if your model and reasoning effort require the default of 1", and "Responses can reject an explicit 1 with reasoning enabled" for `top_p`. The reasoning guide's example says to remove both fields, because "Keeping either can cause another HTTP 400 error." <claim-tag kind="documented"></claim-tag>
- The current flagship, GPT-6.3 Astra, takes a reasoning effort from `low` to `max`, and the guide lists no way to turn reasoning off for it. The guide for the model before it, GPT-6.2 Astra, says to "omit `temperature`, `top_p`, and `top_logprobs`". No sentence says the same for GPT-6.3 Astra by name, so expect to leave both dials at their defaults. <claim-tag kind="inferred"></claim-tag>
- Seed: the Responses reference lists none. The older Chat Completions reference marks `seed` "Deprecated" and says: "Determinism is not guaranteed". <claim-tag kind="documented"></claim-tag>

**Google (Gemini API)**

- `temperature`: "Values can range from [0.0, 2.0]", then: "This field is no longer supported and is silently ignored on Gemini 3.6 Flash and newer models." The same sentence is on `topP` and `topK`. <claim-tag kind="documented"></claim-tag>
- "Gemini 3.5 Flash, Gemini 3.5 Flash-Lite, Gemini 3.6 Flash, Gemini 3.7 Flash, Gemini 3.8 Flash, and all Gemini 4 models deprecate `temperature`, `top_p`, and `top_k`." For Gemini Carbon: "If provided, they are ignored." <claim-tag kind="documented"></claim-tag>
- For Google's Interactions API, the same page says something stricter: "The Interactions API silently ignores in-range `temperature` and `top_p` values with HTTP `200` and no warning. Passing `top_k` or out-of-range values returns HTTP `400`. Future models may return HTTP `400` for any custom value." <claim-tag kind="documented"></claim-tag>
- `seed`: "Seed used in decoding. If not set, the request uses a randomly generated seed." The page does not say whether the same seed gives the same text. <claim-tag kind="documented"></claim-tag>
- Its advice in place of the dials: "To improve determinism, define a system instruction with explicit rules for your specific use case." <claim-tag kind="documented"></claim-tag>

So on 25 December 2026 the newest flagship models of all three vendors sample with settings you cannot change. One returns an error if you try, one may, and one ignores the field or rejects it, depending on the field and the API. None of the pages listed here says why.

**Open stacks, where you still hold every dial**

| Stack | Defaults | Order of the stages |
|---|---|---|
| Hugging Face `transformers` | greedy unless `do_sample=True`; then `temperature` 1.0, `top_k` 50, `top_p` 1.0 | temperature, top-k, top-p, min-p |
| llama.cpp server | `temperature` 0.8, `top_k` 40, `top_p` 0.95, `min_p` 0.05 | penalties, top-k, top-p, min-p, and temperature last |
| vLLM | `temperature` 1.0 ("Zero means greedy sampling"), `top_p` 1.0, `top_k` 0 (off), `min_p` 0.0 | not stated in the file we read |

A model's own files can override the Hugging Face defaults. vLLM on repeatability: "vLLM does not guarantee the reproducibility of the results by default, for the sake of performance."

Sources: [Anthropic: API versions](https://platform.claude.com/docs/en/api/versioning) · [Anthropic: migrating to 2026-10-21](https://platform.claude.com/docs/en/api/migration-2026-10-21) · [Anthropic: sampling parameters table](https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration) · [Anthropic: create a message](https://platform.claude.com/docs/en/api/messages/create) · [Anthropic: glossary](https://platform.claude.com/docs/en/about-claude/glossary) · [Anthropic: Opus 5.6 migration guide](https://platform.claude.com/docs/en/models/opus-5-6/migration-guide) · [OpenAI: create a response](https://developers.openai.com/api/reference/resources/responses/methods/create) · [OpenAI: create a chat completion](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) · [OpenAI: reasoning guide](https://developers.openai.com/api/docs/guides/reasoning) · [OpenAI: GPT-6.2 Astra guide](https://developers.openai.com/api/docs/guides/latest-model/gpt-6.2-astra.md) · [Google: generating content](https://aistudio.google.com/api-reference/generate-content) · [Google: what's new in Gemini 3.6](https://aistudio.google.com/docs/whats-new-gemini-3.6) · [Google: what's new in Gemini Carbon](https://aistudio.google.com/docs/whats-new-gemini-4-carbon) · [Hugging Face: generation configuration](https://github.com/huggingface/transformers/blob/main/src/transformers/generation/configuration_utils.py) · [Hugging Face: generation utils](https://github.com/huggingface/transformers/blob/main/src/transformers/generation/utils.py) · [llama.cpp server README](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md) · [vLLM sampling parameters](https://github.com/vllm-project/vllm/blob/main/vllm/sampling_params.py) · [vLLM: reproducibility](https://docs.vllm.ai/en/latest/usage/reproducibility/)

</right-now>

**What to do with this as an engineer**

1. Before you write `temperature=0` into code, check that the model you call accepts it. On current flagship models it is an error or is ignored.
2. Never build on "the same request gives the same answer". If you need the same answer twice, store the first one.
3. Get consistency from things you do control: a precise prompt, a fixed output format, and code that checks the result.
4. Treat one output as one sample. When it matters, ask several times and compare, or test each answer.
5. If you must control the sampler, run an open model on a stack that exposes it, and write down the settings *and* the stack's order of stages.

## Go deeper

### Where softmax comes from

You need a rule that turns any list of scores into probabilities. Ask four things of it, and softmax is nearly the only answer.

1. **Every result is positive.** Scores can be negative, so you need a function that maps any number to a positive one. `exp` does.
2. **The results add up to 1.** Divide each by the total. Any list of positive numbers can be fixed this way.
3. **A higher score gives a higher probability.** `exp` always rises, so the order is kept.
4. **Only gaps matter.** You saw it in The idea: adding 100 to every score changes nothing. This holds because of one property of `exp`: adding turns into multiplying. `exp(a + c)` equals `exp(a) × exp(c)`. So a shift by `c` multiplies every term by `exp(c)`, on the top and the bottom of the fraction, and it cancels.

Written out, for scores $s_1 \dots s_n$:

$$p_i = \frac{\exp(s_i)}{\exp(s_1) + \exp(s_2) + \dots + \exp(s_n)}$$

From point 4 comes a useful reading of a logit. The ratio of two probabilities depends only on the gap between their scores:

$$\frac{p_i}{p_j} = \exp(s_i - s_j)$$

A gap of 1 means 2.72 times as likely. A gap of 2 means 7.39 times. A gap of 10 means about 22,000 times. In our list ` girl` (18.92) is 1.12 ahead of ` boy` (17.80), and `exp(1.12)` is about 3.06: ` girl` is three times as likely, which matches 69.7% against 22.7%.

`log` is `exp` run backwards: `log(7.39)` is 2. Take the log of a probability and you get back the score, minus one number that is the same for every token (the log of the total). That is all a logit is: a log-probability that has not been shifted into place yet. APIs that return "logprobs" return the shifted version.

With temperature the formula has one more symbol:

$$p_i = \frac{\exp(s_i / T)}{\sum_j \exp(s_j / T)}$$

Now the ratio between two tokens is `exp(gap / T)`. At `T = 0.5` the gap of 1.12 counts as 2.24, and ` girl` is 9.4 times as likely as ` boy`. At `T = 2` it counts as 0.56, and the ratio is 1.75. As `T` goes to 0 every ratio against the leader grows without limit, which is greedy picking. As `T` grows very large every ratio goes to 1, which is a uniform pick over the whole vocabulary.

Holtzman and others, whose paper comes up below, credit temperature to a 1985 paper on Boltzmann machines, a kind of network named after a physicist. The word is borrowed from physics.

### Why real code subtracts the biggest score first

Your `softmax` has a bug that these ten scores never trigger. Run this.

<py-cell id="d0-overflow" title="The bug" uses="little_logits" needs="s1-softmax" expect-error>
<script type="text/x-python" data-part="starter">
print(softmax([18.92, 17.80, 15.65]))         # fine
print(softmax([1000.0, 999.0, 998.0]))        # the same gaps as 2, 1, 0
</script>
</py-cell>

`OverflowError: math range error`. A Python float cannot hold a number as large as `exp(1000)`. It gives up near `exp(710)`. Scores of 1,000 are rare, but a score of 18.92 divided by a temperature of 0.02 is 946.

The fix uses the fact you already know: only gaps matter. Subtract the biggest score from every score first. The biggest becomes 0, the rest become negative, and `exp` of a negative number is between 0 and 1. Nothing can overflow. The cell stops at the first error, so until your shift is right you will see `OverflowError` again, not a check message.

<py-cell id="d1-stable" title="Exercise · a softmax that cannot overflow" uses="little_logits">
<script type="text/x-python" data-part="starter">
import math

def softmax(scores):
    biggest = max(scores)
    exps = [math.exp(____) for s in scores]    # shift every score so that the biggest becomes 0
    total = sum(exps)
    return [e / total for e in exps]

print([round(p, 3) for p in softmax([1000.0, 999.0, 998.0])])
print([round(p, 3) for p in softmax([-1000.0, -1001.0, -1002.0])])
print([round(p, 3) for p in softmax([s / 0.02 for s in LOGITS])])   # temperature 0.02
</script>
<script type="text/x-python" data-part="solution">
import math

def softmax(scores):
    biggest = max(scores)
    exps = [math.exp(s - biggest) for s in scores]    # shift every score so that the biggest becomes 0
    total = sum(exps)
    return [e / total for e in exps]

print([round(p, 3) for p in softmax([1000.0, 999.0, 998.0])])
print([round(p, 3) for p in softmax([-1000.0, -1001.0, -1002.0])])
print([round(p, 3) for p in softmax([s / 0.02 for s in LOGITS])])   # temperature 0.02
</script>
<script type="text/x-python" data-part="check">
try:
    _big = softmax([1000.0, 999.0, 998.0])
except OverflowError:
    raise AssertionError("softmax([1000, 999, 998]) still overflows. Subtract the biggest score inside exp: math.exp(s - biggest).")
assert all(abs(_a - _b) < 1e-3 for _a, _b in zip(_big, [0.665, 0.245, 0.090])), f"softmax([1000, 999, 998]) should be about [0.665, 0.245, 0.09], the same as for [2, 1, 0]. You returned {[round(_x, 3) for _x in _big]}. The shift is each score minus the biggest one: math.exp(s - biggest)."
try:
    _low = softmax([-1000.0, -1001.0, -1002.0])
except ZeroDivisionError:
    raise AssertionError("softmax([-1000, -1001, -1002]) divides by zero: every exp came out as 0.0. Shift by the biggest score, math.exp(s - biggest), so that the biggest term is exp(0) = 1.")
assert all(abs(_a - _b) < 1e-3 for _a, _b in zip(_low, [0.665, 0.245, 0.090])), f"Very negative scores with gaps of 1 should also give about [0.665, 0.245, 0.09]. You returned {[round(_x, 3) for _x in _low]}."
assert all(abs(_a - _b) < 1e-9 for _a, _b in zip(softmax([2.0, 1.0, 0.0]), [0.6652409557748219, 0.24472847105479764, 0.09003057317038046])), "Ordinary scores must give the same answer as before."
</script>
<div data-hint>After the shift the biggest score should be 0: <code>s - biggest</code>.</div>
<div data-hint>Still <code>OverflowError</code>, or now <code>ZeroDivisionError</code>? Then the shift is missing or goes the wrong way. It is each score minus the biggest one, inside <code>math.exp(...)</code>.</div>
</py-cell>

The second line of output is the other half of the bug. With very negative scores the plain version does not overflow. Every `exp` rounds to 0.0, the total is 0.0, and the division fails. The shifted version handles both. Library softmax functions usually do this. The local model in this page does too: its code is `Math.exp((logits[i] - max) / temperature)`.

### How spread out: entropy

You have seen sharp and flat probabilities. One number measures that: the [[entropy]]. For each token, multiply its probability by the log of that probability and flip the sign. Then add them all up. With log base 2 the unit is the bit. A fair coin has 1 bit. A choice between 8 equally likely tokens has 3 bits. A token with 100% has 0 bits.

A handy reading: 2 to the power of the entropy is the *effective number of choices*, the number of equally likely options that would be just as uncertain.

<py-cell id="d2-entropy" title="Exercise · entropy in bits" uses="little_logits,sampler">
<script type="text/x-python" data-part="starter">
import math

def entropy_bits(probs):
    # For every token that can be picked: minus its probability times the log2 of its probability.
    return sum(____ for p in probs if p > 0)

print(entropy_bits([0.5, 0.5]), entropy_bits([0.125] * 8), entropy_bits([1.0, 0.0]))
for t in [0.5, 1.0, 2.0, 5.0]:
    h = entropy_bits(softmax(with_temperature(LOGITS, t)))
    print(f"T = {t}: {h:.2f} bits, like {2 ** h:.1f} equally likely tokens")
</script>
<script type="text/x-python" data-part="solution">
import math

def entropy_bits(probs):
    # For every token that can be picked: minus its probability times the log2 of its probability.
    return sum(-p * math.log2(p) for p in probs if p > 0)

print(entropy_bits([0.5, 0.5]), entropy_bits([0.125] * 8), entropy_bits([1.0, 0.0]))
for t in [0.5, 1.0, 2.0, 5.0]:
    h = entropy_bits(softmax(with_temperature(LOGITS, t)))
    print(f"T = {t}: {h:.2f} bits, like {2 ** h:.1f} equally likely tokens")
</script>
<script type="text/x-python" data-part="check">
_coin = entropy_bits([0.5, 0.5])
assert abs(_coin - 0.6931) > 1e-3, f"A fair coin gave {_coin:.3f}. That is the answer with math.log, which uses base e. For bits, use math.log2(p)."
assert abs(_coin + 1.0) > 1e-9, "A fair coin gave -1.0. The sign is flipped. The log of a probability is negative, so each term needs a minus: -p * math.log2(p)."
assert abs(_coin - 1.0) < 1e-9, f"A fair coin has exactly 1 bit. You returned {_coin!r}. Each term is -p * math.log2(p)."
assert abs(entropy_bits([0.125] * 8) - 3.0) < 1e-9, f"Eight equally likely tokens have 3 bits. You returned {entropy_bits([0.125] * 8)!r}."
assert entropy_bits([1.0, 0.0]) == 0, f"A certain outcome has 0 bits. You returned {entropy_bits([1.0, 0.0])!r}."
assert abs(entropy_bits([0.9, 0.1]) - 0.469) < 1e-3, f"entropy_bits([0.9, 0.1]) should be about 0.469. You returned {entropy_bits([0.9, 0.1]):.3f}. Each term is minus the probability times its own log: -p * math.log2(p)."
</script>
<div data-hint>The log in base 2 is <code>math.log2(p)</code>. It is negative for any probability below 1.</div>
<div data-hint>One term: <code>-p * math.log2(p)</code>.</div>
</py-cell>

At `T = 1` our ten-token list has 1.33 bits: it is like choosing between 2.5 equally likely tokens. At `T = 2` it is like 6. Temperature is a dial on entropy. On the full model, the prompt `They all lived happily ever` gave 0.22 bits and `Tom was scared of the` gave 8.3 bits, which is like choosing among about 300 tokens. That range, from one obvious token to hundreds of reasonable ones, is the range a cut has to cope with. A fixed top-k cannot.

### Nucleus sampling: what the paper showed

Top-p comes from "The Curious Case of Neural Text Degeneration" by Holtzman, Buys, Du, Forbes and Choi ([arXiv 1904.09751](https://arxiv.org/abs/1904.09751), first posted 22 April 2019, published at the ICLR conference in 2020). They defined the top-p vocabulary as "the smallest set such that" its probabilities add up to at least `p`, which is your `top_p`.

They generated 5,000 passages of up to 200 tokens with GPT-2 Large and compared each method with text written by people:

| Method | Passages that ended stuck in a loop | Note |
|---|---|---|
| Text written by people | 0.28% | |
| Greedy | 73.66% | |
| Beam search, 16 beams | 28.94% | |
| Sampling from everything | 0.22% | "incoherent and almost unrelated to the context" |
| Top-k = 40 | 0.78% | |
| Nucleus, p = 0.95 | 0.36% | best score in their combined human and statistical test |

A passage counts as stuck when a phrase of two or more tokens repeats at least three times at its end.

Two findings carry beyond that model. First, the most probable text is not the most human text: people do not write what a model finds most likely. Second, the tail is the problem with plain sampling. In their words it is "tens of thousands of candidate tokens with relatively low probability that are over-represented in the aggregate". You saw it at temperature 2.

The limits matter too. This was one model from 2019, in English, on open-ended continuation of web text. The paper says that tasks where the output is tightly tied to the input, such as translation, are a different case. It says nothing about chat models, reasoning models or code. `p = 0.95` is the value in their main table, not a law.

Optional viewing: Karpathy samples from a model with a seeded generator in ["building makemore"](https://www.youtube.com/watch?v=PaCmpygFfXo) (7 Sep 2022), in the chapter [sampling from the model at 24:02](https://www.youtube.com/watch?v=PaCmpygFfXo&t=1442s), and builds softmax in [transforming neural net outputs into probabilities at 1:18:46](https://www.youtube.com/watch?v=PaCmpygFfXo&t=4726s). For code, the `generate` method of his [nanoGPT `model.py`](https://github.com/karpathy/nanoGPT/blob/master/model.py) is your pipeline with temperature and top-k in eight lines, and `sample` in [llama2.c `run.c`](https://github.com/karpathy/llama2.c/blob/master/run.c) is the same in C with top-p.

### A small top-p is not greedy

A settings file says `top_p: 0.1`, with the comment "greedy mode". Top-k 1 keeps one token. Top-p 0.1 keeps "the smallest set that adds up to 10%". Are they the same thing?

<predict-q id="d-greedy" kind="choice">

Do top-k = 1 and top-p = 0.1 always give the same text?

- Yes. Both keep only the top token
- No. Top-p 0.1 keeps a random tenth of the tokens
- <span data-correct>Only while the top token alone holds at least 10%</span>

<div slot="reveal">

**Only while the top token alone holds at least 10%.** The two boxes below show a case where it does not.

</div>
</predict-q>

Both boxes start at temperature 2. The first has top-k at 1 and the second has top-p at 0.10. Press **Generate 20 tokens** in each.

<model-play id="mp-dk" mode="generate" prompt="Once upon a time, there was a little" controls="temperature,top-k,top-p,seed" temperature="2" top-k="1"></model-play>

<model-play id="mp-dp" mode="generate" prompt="Once upon a time, there was a little" controls="temperature,top-k,top-p,seed" temperature="2" top-p="0.1"></model-play>

The top-k box wrote the greedy text: `...a little girl named Lily. She loved to play outside in the sunshine. One day, she saw a big`. Temperature 0 writes the same text with any seed: no random number is drawn there, so the seed has nothing to decide. The top-p box gave us `...She loved to play outside in the sun. One day, she saw a pretty`. At some step the flattened top token held less than 10%. One token was not enough to reach 0.1, a second was let in, and the dice chose it.

Now drag **Temperature** to 1 in both boxes and generate again. The two texts are the same. At temperature 1 the top token held more than 10% at every step, so the smallest set was always one token.

Temperature 0 and top-k 1 always mean greedy. A small top-p only sometimes does. When you want greedy picking, ask for it by name.

### Min-p, and other ways to cut

Top-p has another weak spot. At a high temperature the bars are flat, so "the smallest set that reaches 0.9" becomes huge and lets the junk back in. At temperature 2 on our prompt, top-p 0.9 keeps about 1,400 tokens.

**Min-p** cuts by comparing with the leader. Keep a token only if its probability is at least `min_p` times the top token's probability. With `min_p = 0.1` and a top token at 60%, the bar is 6%. With a top token at 9%, the bar is 0.9%. The threshold moves with the model's confidence. It comes from Nguyen and others, "Turning Up the Heat" ([arXiv 2407.01082](https://arxiv.org/abs/2407.01082), an oral at ICLR 2025), who report that it helps "especially at higher temperatures". Their tests were on Mistral and Llama 3 models. That result is disputed. A later analysis, "Min-p, Max Exaggeration" ([arXiv 2506.13681](https://arxiv.org/abs/2506.13681), 16 June 2025), concludes that the evidence in the original paper "fails to support claims that min-p improves quality, diversity, or a trade-off between quality and diversity". So learn the mechanism, and measure before you prefer it to top-p. Hugging Face, vLLM and llama.cpp all have a `min_p` setting.

<py-cell id="d3-minp" title="Exercise · min-p" uses="little_logits,sampler">
<script type="text/x-python" data-part="starter">
def min_p(probs, threshold):
    bar = ____                                         # threshold times the biggest probability
    keep = [i for i in range(len(probs)) if probs[i] >= bar]
    total = sum(probs[i] for i in keep)
    return [probs[i] / total if i in keep else 0.0 for i in range(len(probs))]

hot = softmax(with_temperature(LOGITS, 2.0))
print("top-p 0.9 at T = 2:")
show(top_p(hot, 0.9))
print()
print("min-p 0.2 at T = 2:")
show(min_p(hot, 0.2))
</script>
<script type="text/x-python" data-part="solution">
def min_p(probs, threshold):
    bar = threshold * max(probs)                       # threshold times the biggest probability
    keep = [i for i in range(len(probs)) if probs[i] >= bar]
    total = sum(probs[i] for i in keep)
    return [probs[i] / total if i in keep else 0.0 for i in range(len(probs))]

hot = softmax(with_temperature(LOGITS, 2.0))
print("top-p 0.9 at T = 2:")
show(top_p(hot, 0.9))
print()
print("min-p 0.2 at T = 2:")
show(min_p(hot, 0.2))
</script>
<script type="text/x-python" data-part="check">
_got = min_p([0.6, 0.3, 0.07, 0.03], 0.1)
_kept = sum(1 for _x in _got if _x > 0)
assert _kept != 4, f"With threshold 0.1 and a top probability of 0.6, the bar is 0.06, so the token with 0.03 must be cut. You kept all four: {_got!r}. The bar is threshold * max(probs)."
assert _kept != 2, f"You kept two tokens: {[round(_x, 3) for _x in _got]}. The token with 0.07 should stay. It looks as if the bar was the threshold itself, 0.1. The bar is the threshold times the biggest probability: 0.1 * 0.6 = 0.06."
assert _kept != 1, f"You kept only the top token: {_got!r}. It looks as if the bar was max(probs) itself. Multiply it by the threshold: threshold * max(probs)."
assert _kept == 3 and _got[3] == 0, f"min_p([0.6, 0.3, 0.07, 0.03], 0.1) should keep the first three: the bar is 0.1 * 0.6 = 0.06. You returned {_got!r}."
assert abs(sum(_got) - 1) < 1e-9, f"The kept probabilities should add up to 1. Yours add up to {sum(_got):.3f}."
assert min_p([0.5, 0.3, 0.2], 1.0) == [1.0, 0.0, 0.0], "With threshold 1.0 only the top token reaches the bar."
assert sum(1 for _x in min_p([0.5, 0.3, 0.2], 0.0) if _x > 0) == 3, "With threshold 0 nothing is cut."
</script>
<div data-hint>The biggest probability is <code>max(probs)</code>. The bar is the threshold times that.</div>
</py-cell>

At temperature 2 on the ten-token list, top-p 0.9 keeps seven tokens and min-p 0.2 keeps two. The bar is 0.2 × 40.8%, about 8.2%, and ` bird` at 8.0% just misses it.

Three more settings change the scores according to what has *already been written*. They are there to stop loops.

- **Repetition penalty** (Hugging Face `repetition_penalty`, llama.cpp `repeat_penalty`). "1.0 means no penalty." A value above 1 lowers the score of every token that appeared recently, or anywhere so far, depending on the stack: llama.cpp looks back `repeat_last_n` tokens, 64 by default.
- **Frequency penalty.** Google's wording: applied to the next token's log-probabilities, "multiplied by the number of times each token has been seen". A word used five times is pushed down five times as hard.
- **Presence penalty.** Google's wording again: "This penalty is binary on/off and not dependant on the number of times the token is used (after the first)." It pushes towards new words and new topics.

OpenAI's Chat Completions reference gives both penalties a range of -2.0 to 2.0, default 0. They make the sampler depend on history: it is no longer a function of the current scores alone. [Sampling in depth](#/l/7-inference/sampling-in-depth) builds these and shows where each one sits in a serving stack.

### Logit bias: edit the scores yourself

Before any of this, you can change the scores by hand. OpenAI's Chat Completions reference has `logit_bias`, a map from token id to a number from -100 to 100: "Mathematically, the bias is added to the logits generated by the model prior to sampling." llama.cpp has the same setting, and accepts `false` to mean "never".

<py-cell id="d4-bias" title="Ban a token, favour a token" uses="little_logits,sampler">
<script type="text/x-python" data-part="starter">
bias = {"girl": -100.0, "duck": 2.0}       # never "girl"; "duck" gets 2 extra points

biased = [score + bias.get(token, 0.0) for token, score in zip(TOKENS, LOGITS)]
show(softmax(biased))
</script>
</py-cell>

` girl` falls to 0.0% and ` boy` takes over. ` duck` moved up by 2 points, which made it 7.39 times as likely as before against everything else. A bias is a blunt tool. It acts on tokens, not on words: ` girl`, `girl` and ` Girl` are three different tokens, and banning one leaves the other two.

### Structured output is a sampler stage too

When you ask an API for JSON that matches a schema, something has to stop the model from writing a token that breaks it. In llama.cpp this is part of the sampler and is documented as "grammar-based sampling": a grammar says which tokens may come next, and every other token is removed before the pick. It is a cut, like top-k, except that the rule comes from a grammar and not from the probabilities.

The hosted vendors describe the result more than the mechanism. Anthropic: "The API compiles JSON schemas into grammars". OpenAI: Structured Outputs "constrains" the model's output to your schema. <claim-tag kind="documented"></claim-tag> That they also remove invalid tokens at each step is a reasonable reading, not something they spell out. <claim-tag kind="inferred"></claim-tag>

Why this matters for sampling settings:

- The grammar makes the output *valid*. It does not make it *right*. Among the valid tokens the sampler still picks at random. A hot sampler gives valid JSON with odd values in it.
- A cut and a grammar can fight. If top-k keeps 5 tokens and the grammar allows none of them, nothing is left to pick. What happens then depends on the order in which the stack applies them, so test the combination you use.
- A grammar can force the model down a path it rated as unlikely. Suppose the model wanted to write a sentence, and only `{` is allowed. Every later score then comes from text the model would not have chosen. Ask for the format in the prompt as well, so that the grammar seldom has to overrule the model.

### Beam search, and why chat models do not use it

Greedy picking takes the best token now. **Beam search** keeps several candidate texts alive at each step, extends each one, and at the end returns the text with the highest total probability. Hugging Face's guide says it is "best suited for input-grounded tasks, like describing an image or speech recognition".

For open-ended text it fails in the way the table above shows: 28.94% of passages stuck in a loop with 16 beams, against 0.28% for people. The most probable long text is a dull one. There are engineering costs as well. Each step runs the model on every beam, and the text cannot be shown while it is written, because a beam that looks best now may be dropped later. None of the three hosted API references we read on 25 December 2026 has a beam setting.

### The order of the stages

Your `sample` does temperature, then top-k, then top-p. That is Hugging Face's order. llama.cpp's default order ends with temperature: it cuts first, on the model's own probabilities, and only then flattens what is left.

<py-cell id="d5-order" title="Same numbers, two orders" uses="little_logits,sampler">
<script type="text/x-python" data-part="starter">
T, P = 2.0, 0.9

print("Temperature first, then top-p:")
show(top_p(softmax(with_temperature(LOGITS, T)), P))

print()
print("Top-p first, then temperature on what is left:")
kept = top_p(softmax(LOGITS), P)                       # cut on the model's own probabilities
left = [s if q > 0 else float("-inf") for s, q in zip(LOGITS, kept)]   # a cut token gets the lowest possible score
show(softmax(with_temperature(left, T)))
</script>
</py-cell>

Temperature first: seven tokens can be picked. Cut first: two. The settings are the same and the behaviour is not. With the cut first, temperature can never bring junk back, because the junk is already gone. This is why a settings file copied from one stack to another can behave differently, and why the setting names alone do not describe a sampler.

Note the trick in the middle. A cut token is given a score of minus infinity. `exp` of that is 0, so the token can never be picked. nanoGPT's `generate` works this way: it sets the cut scores to minus infinity and runs softmax once at the end.

There is one more order effect, inside your own function. Top-p after top-k measures `p` against what top-k left, not against the original. On the real model with our prompt, top-p 0.9 alone keeps three tokens. Top-k 5 followed by top-p 0.9 keeps two, because the five survivors were rescaled first and ` girl` plus ` boy` then hold 95%.

### Choosing settings

Starting points, not rules. Measure on your own task before you believe any row.

| Task | What you want | Where you hold the dials | On a hosted model with no dials |
|---|---|---|---|
| Extraction, classification, routing | the same answer for the same input | greedy (`temperature` 0) and a grammar or schema | schema-constrained output, a strict prompt, a validator; store results you must not see change |
| Code | correct first, varied second | low temperature, or greedy | ask for several candidates and run the tests on each |
| Summaries, answers from documents | faithful, some freedom of wording | temperature below 1, top-p about 0.9 | a prompt that quotes its sources; check claims against them |
| Brainstorming, names, story ideas | many different good options | temperature about 1, top-p 0.9 to 0.95, or min-p; several seeds | ask for a list of different options in one request, or ask several times |
| Test sets that score the model (evals) | a number you can compare next week | every setting and the seed written down | run each case several times and report the spread |

Three notes. OpenAI's reference describes the scale in one line: "Higher values like 0.8 will make the output more random, while lower values like 0.2 will make it more focused and deterministic." llama.cpp's defaults are a worked example of a balanced setting: temperature 0.8, top-k 40, top-p 0.95, min-p 0.05. And a temperature of 2 without a cut gives the text you saw in Break it.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| HTTP 400 after moving to a newer model | The request still sends `temperature`, `top_p` or `top_k` | Read the error body. Remove the fields, also from any framework's configuration |
| The setting has no effect at all | The model ignores it without an error, or the stack samples only when a flag is on (`do_sample=True`) | Send two extreme values and compare 20 outputs of each |
| "Temperature 0" output differs between runs | Arithmetic differences between machines or batches, a changed model version, or hidden text added to the prompt | Log the full request and the model id. Compare the two outputs token by token to find the first difference |
| `OverflowError`, `inf` or `nan` in your own sampler | `exp` of a large number, often at a very low temperature | Subtract the biggest score before `exp` |
| `ZeroDivisionError` in your own sampler | Dividing by a temperature of 0 | Treat 0 as greedy picking, before any division |
| Top-p seems to do nothing | The model is very sure, so one token already reaches `p`. Or `p` is 1 | Print how many tokens survive at each step |
| Garbage tokens in the middle of good text | High temperature with no cut, or a top-p close to 1 on a flat step | Lower the temperature, or add top-k or min-p |
| Text falls into a loop | Greedy picking, or a very low temperature | Sample, or add a repetition penalty |
| A seeded test passes locally and fails in CI | Another library version or other hardware: the same seed, different arithmetic | Do not assert on exact text. Assert on its structure, or mock the model |
| Valid JSON with wrong values | A grammar made it valid, and a hot sampler chose the values | Lower the temperature for that call, and validate values in code |

### In production

- **Log the sampler settings with every request**, along with the model id. "What did we send?" is the first question of any investigation.
- **Variation is a cost.** Each different output for the same input is a cache miss, a diff in a snapshot test and a support ticket that cannot be reproduced. Decide where you want variation and remove it elsewhere, by storing results.
- **Do not use temperature as a quality dial.** If answers are wrong at 0.7 they are usually wrong at 0.2 too, only more consistently. Fix the prompt or the context first.
- **Sampling is cheap.** The model call costs milliseconds to seconds. The sampler costs a sort of the vocabulary. No setting here changes your bill, except through the length of what gets written.
- **A vendor can change the sampler under you.** The settings are theirs on current flagship models. A model update can change how varied the outputs are, with no change in your code. A test set that runs every case several times will show it. Such a test set is called an eval, and [module 11](#/map) builds one.

### Harder exercises

1. Rewrite `top_p` to work on scores, not probabilities, and return scores with minus infinity for the cut tokens. Then build `sample` as: edit the scores stage by stage, one softmax at the end. Check that it gives the same picks as your version for 1,000 seeded draws.
2. Add a `min_keep` argument to `top_p` so that at least that many tokens always survive. Which settings of `p` make it matter?
3. Write `repetition_penalty(scores, seen, penalty)`. A positive score of a seen token is divided by the penalty and a negative one is multiplied by it. Why are the two cases different? Try it on a list with negative scores.
4. Draw 10,000 samples at `T = 1` and compare the counts with the probabilities. How far off is the count for ` fish`, in percent of its expected value? How many draws do you need before it is within 10%?
5. Write beam search with 2 beams over the toy model from [Run a tiny model](#/l/0-start/run-a-tiny-model). Find a prompt where it returns a different text from greedy picking, and compare the total probability of both.
6. Using the entropy cell, find the temperature at which the ten-token list has exactly 2 bits. Do it by trying values, then by bisection.

### Interview questions

**What does temperature do, exactly?**
It divides every logit by `T` before softmax. Below 1 it widens the gaps between scores, so the probabilities get sharper. Above 1 it narrows them, so the probabilities get flatter. It never changes the order of the tokens. `T = 0` is treated as greedy picking. It is a setting of the sampler, and the model's output is the same at every temperature.

**Top-k or top-p: what is the difference, and why did top-p become the usual choice?**
Top-k keeps a fixed number of tokens. Top-p keeps the smallest set whose probabilities reach `p`, so the count changes at every step: one token when the model is sure, hundreds when it is not. A fixed `k` is too loose in the first case and too tight in the second. Holtzman and others showed this on GPT-2 in 2019.

**We set temperature to 0 and still got different outputs. Why?**
Greedy picking removes the random draw, but the scores come from arithmetic in limited precision, which can differ in the last digit between machines, library versions and the other requests sharing a machine. A near-tie can flip, and one different token changes everything after it. The model version or hidden parts of the prompt may also have changed. Anthropic's documentation says outputs may vary even at temperature 0.

**Why subtract the maximum logit before `exp`?**
`exp` of a large number overflows, and `exp` of very negative numbers underflows to 0 and gives a division by zero. Softmax depends only on the gaps between scores, so subtracting the maximum changes nothing in the result and keeps every `exp` between 0 and 1.

**In what order would you apply temperature, top-k and top-p, and does it matter?**
A common order is temperature, top-k, top-p, then renormalise and draw. It matters. With temperature first, a high temperature widens the set that top-p keeps. With the cut first, temperature only reshapes the survivors. Stacks differ, so the order is part of the configuration.

**Why not always take the most likely token?**
For short answers with one right form it is a sound choice. For long open-ended text, greedy picking and beam search give repetitive, generic output: in the nucleus sampling paper, 73.66% of greedy passages from GPT-2 Large ended stuck in a loop. The most probable text is not what people write.

**How would you make an LLM feature repeatable when the API has no temperature and no seed?**
Constrain the output with a schema, make the prompt specific, validate in code, and store the result so that the same input is served from storage. For tests, mock the model or assert on structure. When you measure quality, run each case several times and report the spread.

**What is a logit?**
The raw score a model gives a token before softmax. It is a log-probability up to a constant that is the same for every token. A gap of `d` between two logits means one token is `exp(d)` times as likely as the other.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="divide by T before softmax">

Where in the pipeline is temperature applied, and what does `T = 0.5` do to the probabilities?

<div slot="answer">

Every score is divided by `T`, before softmax. `T = 0.5` doubles the gaps between scores, so the top token's share grows and the rest shrink: the probabilities get sharper. The order of the tokens does not change, and the model is not involved.

</div>
</recall-q>
<recall-q id="r2" answer="2">

The sorted probabilities are 0.5, 0.3, 0.1, 0.06 and 0.04. How many tokens does top-p = 0.75 keep, and what is the top token's probability afterwards?

<div slot="answer">

Two. 0.5 alone is below 0.75. Adding 0.3 gives 0.8, which reaches it, and the token that crosses the line is kept. The two survivors are rescaled: 0.5 ÷ 0.8 = 0.625 and 0.3 ÷ 0.8 = 0.375.

</div>
</recall-q>
<recall-q id="r3">

A teammate says: "We call the model with temperature 0, so the output is deterministic." Give two reasons this can be wrong.

<div slot="answer">

First, the model may not accept the setting. On current flagship models from Anthropic, OpenAI and Google, temperature is rejected, restricted or silently ignored, and the model samples at the vendor's default. Second, even true greedy picking is not a promise: the arithmetic can differ in the last digit between machines or batches, a near-tie flips, and everything after that token differs. Anthropic's documentation says outputs can vary at temperature 0.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="holtzman-nucleus-sampling,karpathy-nanogpt-generate,karpathy-llama2c-run,karpathy-makemore-sampling-chapters,hf-generation-strategies,transformer-explainer,llamacpp-server-sampling,minp-paper,anthropic-api-2026-10-21,vllm-reproducibility"></res-list>
