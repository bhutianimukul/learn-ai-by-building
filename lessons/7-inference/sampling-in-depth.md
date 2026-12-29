---
id: 7-inference/sampling-in-depth
title: Sampling in depth
build: The sampler of a model server: penalties that look at the text so far, three cuts, and one request's own settings and dice, all in plain Python.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["temperature", "softmax", "top-p"]
widget: sampling-in-depth
sources:
  - Hugging Face, transformers generation/logits_process.py | https://github.com/huggingface/transformers/blob/main/src/transformers/generation/logits_process.py | opened 2026-12-26
  - Hugging Face, transformers generation/utils.py | https://github.com/huggingface/transformers/blob/main/src/transformers/generation/utils.py | opened 2026-12-26
  - Keskar et al., CTRL: A Conditional Transformer Language Model for Controllable Generation | https://arxiv.org/abs/1909.05858 | 2019-09-11
  - vLLM, sampling_params.py | https://github.com/vllm-project/vllm/blob/main/vllm/sampling_params.py | opened 2026-12-26
  - vLLM, the GPU sampler | https://github.com/vllm-project/vllm/blob/main/vllm/v1/worker/gpu/sample/sampler.py | opened 2026-12-26
  - vLLM, gumbel.py | https://github.com/vllm-project/vllm/blob/main/vllm/v1/worker/gpu/sample/gumbel.py | opened 2026-12-26
  - vLLM, Quickstart | https://docs.vllm.ai/en/latest/getting_started/quickstart/ | opened 2026-12-26
  - vLLM, Reproducibility | https://docs.vllm.ai/en/latest/usage/reproducibility/ | opened 2026-12-26
  - vLLM, Batch invariance | https://docs.vllm.ai/en/latest/features/batch_invariance/ | opened 2026-12-26
  - llama.cpp, llama-sampler.cpp | https://github.com/ggml-org/llama.cpp/blob/master/src/llama-sampler.cpp | opened 2026-12-26
  - llama.cpp, server README | https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md | opened 2026-12-26
  - Qwen2.5-7B-Instruct, generation_config.json | https://huggingface.co/Qwen/Qwen2.5-7B-Instruct/blob/main/generation_config.json | opened 2026-12-26
---

In [the first sampling lesson](#/l/0-start/sampling) you wrote a sampler: scores in, one [[token]] out. It looked at one row of scores and nothing else.

The sampler of a real server knows more. It remembers what was already written, so that it can hold back repeats. It serves many people at once, each with their own settings and their own dice. In this lesson you add both.

### What runs on this page

- **A very small word model.** It counts which word follows which in a text of 31 words. Its score for a word is the logarithm of that count (plus 0.1). No neural network runs here. The sampler around it is the real thing.
- **Quotes and settings from three open projects**: Hugging Face Transformers, vLLM and llama.cpp. We read their code. We did not run it.
- All printed numbers come from a terminal run of the code on this page.

## Predict

<predict-q id="p-negative" kind="choice">

A **repetition penalty** should make a word that was already written less likely. The first recipe for it: divide the word's score by 1.2. Two words were already written. One has the score 3, the other −3. What does the division do?

- Both become less likely
- <span data-correct>The first becomes less likely, the second more likely</span>
- Both become more likely

<div slot="reveal">

3 ÷ 1.2 = 2.5, which is lower. But −3 ÷ 1.2 = **−2.5, which is higher**. The word that should be punished gets a reward.

A comment in llama.cpp's code says about this recipe that it "would cause tokens with negative logits to become more likely, which is obviously wrong". You write the repaired version in Step 1.

</div>
</predict-q>

## Play

The model continues the word `the`. At the start all dials are off and the best word always wins.

1. Read the text. What is wrong with it?
2. Move **Frequency penalty** to 0.5, then to 1. Read to the end each time.
3. Put it back. Move **Repetition penalty** to 2. Does the loop stay away?
4. Reset. Set **Temperature** to 1 and try two seeds. Then add **Min-p** 0.1.

<word-dials id="dials"></word-dials>

Press any word above. The player shows how it was chosen.

<flow-player flow="dial-by-dial" input-from="#dials" title="One word, dial by dial"></flow-player>

## The idea

### A loop is a memory problem

Without dials the text is `server is full . the server is full . the …` for ever. The model sees the same last word, gives the same scores, and [[greedy picking|greedy-decoding]] takes the same winner. Larger models see more than one word, but the paper you met in the first lesson found the same: 74% of GPT-2's greedy texts ended in a loop.

So the sampler gets a memory: the list of words so far. Three penalties use it.

| Penalty | What it does to a word that was used | How often |
|---|---|---|
| repetition, θ | positive score ÷ θ, negative score × θ | once per word |
| presence | score − a fixed amount | once per word |
| frequency | score − amount × number of uses | grows with each use |

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="Three penalties. Repetition: divide or multiply. Presence: minus once. Frequency: minus for each use.">
  <text x="14" y="32" font-size="19">repetition: ÷ or ×</text>
  <text x="14" y="70" font-size="19">presence: − once</text>
  <text x="14" y="108" font-size="19">frequency: − per use</text>
  <path class="ink hl" d="M12 118 Q90 125 176 116"/>
  <text x="14" y="146" font-size="17" class="soft">only this one keeps</text>
  <text x="14" y="168" font-size="17" class="soft">growing in a loop</text>
</svg>
</figure>

You saw the difference in Play. With repetition 2 the loop came back at the end. Once *every* word has been used, all are punished in the same way, and the old winner wins again.

<predict-q id="i-freq" kind="number" answer="0.41" tolerance="0.006">

`server` has the score 1.41 and was written twice. The frequency penalty is 0.4 and the presence penalty 0.2. What is its new score?

<div slot="reveal">

**0.41.** 1.41 − 2 × 0.4 − 0.2 = 0.41. Presence counts once, frequency twice.

</div>
</predict-q>

### Settings and dice belong to a request

A server answers many requests in the same pass through the model. The scores come out as one table, a row per request. From then on every row goes its own way: its own temperature, its own cuts, its own history, its own random numbers. Mixing any of these up is a bug that no error message reports. You will cause one in Experiment 2.

## Code along

Four steps. Loaded: `next_scores(history)`, `softmax`, `dice(seed)`, the stages, `write(prompt, n, settings)` and `show`. Scores are dictionaries `{word: score}`. When you define a function again, `write` uses yours.

### Step 1: the repetition penalty

<py-cell id="s1-rep" title="Step 1 · punish what was seen" uses="word_dials">
<script type="text/x-python" data-part="starter">
def repetition_penalty(scores, seen, penalty):
    new = dict(scores)
    for w in set(seen):                      # once per word, however often it was used
        s = scores[w]
        new[w] = ____                        # lower, whatever the sign of s
    return new

print(repetition_penalty({"a": 3.0, "b": -3.0, "c": 1.0}, ["a", "b"], 1.2))
print(write(["the"], 24, {"repetition": 2}))
</script>
<script type="text/x-python" data-part="solution">
def repetition_penalty(scores, seen, penalty):
    new = dict(scores)
    for w in set(seen):                      # once per word, however often it was used
        s = scores[w]
        new[w] = s / penalty if s > 0 else s * penalty                        # lower, whatever the sign of s
    return new

print(repetition_penalty({"a": 3.0, "b": -3.0, "c": 1.0}, ["a", "b"], 1.2))
print(write(["the"], 24, {"repetition": 2}))
</script>
<script type="text/x-python" data-part="check">
_g = repetition_penalty({"a": 3.0, "b": -3.0, "c": 1.0}, ["a", "b", "a"], 1.2)
assert _g["c"] == 1.0, "'c' was not seen, so its score must stay 1.0."
assert _g["b"] < -3, f"'b' had the score -3 and now has {_g['b']:.2f}. That is not lower. A negative score must be multiplied."
assert _g["a"] < 3, f"'a' had the score 3 and now has {_g['a']:.2f}. That is not lower. A positive score must be divided."
assert abs(_g["a"] - 2.5) < 1e-9 and abs(_g["b"] + 3.6) < 1e-9, f"Expected 3 / 1.2 = 2.5 and -3 * 1.2 = -3.6. Yours: {_g['a']:.2f} and {_g['b']:.2f}."
</script>
<div data-hint>Two cases. Which operation makes 3 smaller? Which one makes −3 smaller?</div>
<div data-hint><code>s / penalty if s > 0 else s * penalty</code></div>
</py-cell>

`a` goes to 2.5 and `b` to −3.6. In the text, the loop breaks for a while and then returns.

### Step 2: presence and frequency

These two subtract, so the sign of the score does not matter.

<py-cell id="s2-count" title="Step 2 · count the uses" uses="word_dials">
<script type="text/x-python" data-part="starter">
def count_penalties(scores, written, frequency=0, presence=0):
    new = dict(scores)
    for w in set(written):
        new[w] = scores[w] - ____
    return new

for dials in ({"presence": 1}, {"frequency": 0.5}, {"frequency": 1}):
    print(dials, write(["the"], 30, dials))
</script>
<script type="text/x-python" data-part="solution">
def count_penalties(scores, written, frequency=0, presence=0):
    new = dict(scores)
    for w in set(written):
        new[w] = scores[w] - frequency * written.count(w) - presence
    return new

for dials in ({"presence": 1}, {"frequency": 0.5}, {"frequency": 1}):
    print(dials, write(["the"], 30, dials))
</script>
<script type="text/x-python" data-part="check">
_g = count_penalties({"a": 1.41, "b": 1.0, "c": 1.0}, ["a", "b", "a"], 0.4, 0.2)
assert _g["c"] == 1.0, "'c' was never written. Its score must not change."
assert abs(_g["a"] - 0.21) > 1e-9, "'a' lost the presence penalty twice. Presence counts once, however often the word was used."
assert abs(_g["a"] - 0.81) > 1e-9, "'a' was written twice, so the frequency penalty counts twice."
assert abs(_g["a"] - 0.41) < 1e-9, f"1.41 - 2 * 0.4 - 0.2 = 0.41. Yours: {_g['a']:.2f}."
</script>
<div data-hint>One part grows with <code>written.count(w)</code>, the other does not.</div>
<div data-hint><code>frequency * written.count(w) - presence</code></div>
</py-cell>

Read the last line to its end: `… the log is fine restarts up . the disk …`. In our 31 words `restarts` never comes after `fine`. A full stop belongs there. But the full stop had been used most, so its penalty was the largest. **A penalty does not know which repeats are good.** Full stops, brackets, `the`, a customer's name: a correct text repeats all of them.

### Step 3: min-p without probabilities

You know the three cuts. [[Top-k|top-k]] keeps the k best. [[Top-p|top-p]] keeps the smallest set that adds up to p. [[Min-p|min-p]] keeps every word with at least m times the probability of the best one.

A sampler works on *scores*, so that every stage can follow every other. A cut then means: set the score to minus infinity. For min-p you do not even need [[softmax]]. A probability m times as large is a score that is `log(m)` higher. For m = 0.1 that is 2.30 below the best score.

<py-cell id="s3-minp" title="Step 3 · min-p on scores" uses="word_dials">
<script type="text/x-python" data-part="starter">
def min_p(scores, m):
    if m <= 0:
        return scores
    bar = ____                               # a score, not a probability
    return {w: s if s >= bar else CUT for w, s in scores.items()}

s = next_scores(["the"])
show(s, "all:      ", top=6)
show(min_p(s, 0.1), "min-p 0.1:", top=6)
show(min_p(s, 0.5), "min-p 0.5:", top=6)
</script>
<script type="text/x-python" data-part="solution">
def min_p(scores, m):
    if m <= 0:
        return scores
    bar = max(scores.values()) + math.log(m)                               # a score, not a probability
    return {w: s if s >= bar else CUT for w, s in scores.items()}

s = next_scores(["the"])
show(s, "all:      ", top=6)
show(min_p(s, 0.1), "min-p 0.1:", top=6)
show(min_p(s, 0.5), "min-p 0.5:", top=6)
</script>
<script type="text/x-python" data-part="check">
def _kept(scores, m):
    return sorted(w for w, s in min_p(scores, m).items() if s > CUT)
_s = {"a": 2.0, "b": 1.5, "c": 0.0, "d": -3.0}
_k = _kept(_s, 0.1)
assert _k != [], "Nothing is left. The bar must lie below the best score: log(0.1) is -2.30, so add it."
assert _k != ["a", "b", "c", "d"], "Nothing was cut. The bar should be 2.0 - 2.30 = -0.30 here."
assert _k == ["a", "b", "c"], f"With m = 0.1 the bar is 2.0 + log(0.1) = -0.30: a, b and c stay. You kept {_k}."
assert _kept({"a": -5.0, "b": -5.5, "c": -9.0}, 0.5) == ["a", "b"], "It fails when all scores are negative. Multiplying the best score by m does not work: add log(m)."
assert _kept(_s, 1) == ["a"], "With m = 1 only the best word stays."
</script>
<div data-hint>If p is m times as large, then log p is larger by log(m). For m below 1 that number is negative.</div>
<div data-hint><code>max(scores.values()) + math.log(m)</code></div>
</py-cell>

With 0.1, the nine words that never follow `the` are gone. They had 1% each, so together about 9 rolls in 100. llama.cpp computes the bar in the same way: `max_logit + logf(ctx->p)`.

### Step 4: one request

Now the order: penalties, temperature, cuts, roll. Two questions remain. Which words count as repeats for each penalty? And whose dice?

vLLM's documentation answers the first. The repetition penalty looks at "the prompt and the generated text so far". Presence and frequency look at "the generated text so far".

<py-cell id="s4-choose" title="Step 4 · a whole request" uses="word_dials">
<script type="text/x-python" data-part="setup">
_reference = choose
</script>
<script type="text/x-python" data-part="starter">
def choose(prompt, written, settings, roll):
    s = next_scores(prompt + written)
    s = repetition_penalty(s, ____, settings["repetition"])
    s = count_penalties(s, ____, settings["frequency"], settings["presence"])
    if settings["temperature"] == 0:
        return ranked(s)[0]                              # greedy: the dice stay in the box
    s = with_temperature(s, settings["temperature"])
    s = min_p(top_p(top_k(s, settings["top_k"]), settings["top_p"]), settings["min_p"])
    return pick(s, ____)

ask = {"temperature": 1, "min_p": 0.1, "frequency": 0.3}
for seed in (1, 2, 2):
    print(seed, write(["the"], 14, {**ask, "seed": seed}))
</script>
<script type="text/x-python" data-part="solution">
def choose(prompt, written, settings, roll):
    s = next_scores(prompt + written)
    s = repetition_penalty(s, prompt + written, settings["repetition"])
    s = count_penalties(s, written, settings["frequency"], settings["presence"])
    if settings["temperature"] == 0:
        return ranked(s)[0]                              # greedy: the dice stay in the box
    s = with_temperature(s, settings["temperature"])
    s = min_p(top_p(top_k(s, settings["top_k"]), settings["top_p"]), settings["min_p"])
    return pick(s, roll())

ask = {"temperature": 1, "min_p": 0.1, "frequency": 0.3}
for seed in (1, 2, 2):
    print(seed, write(["the"], 14, {**ask, "seed": seed}))
</script>
<script type="text/x-python" data-part="check">
def _both(prompt, written, **dials):
    _d = {**OFF, **dials}
    return choose(prompt, written, _d, dice(5)), _reference(prompt, written, _d, dice(5))
_p = "the server is up . the".split()
_a, _b = _both(_p, [], repetition=4)
assert _a == _b, "The prompt already says 'server', so the repetition penalty must hold it back. Give it the prompt and the written words."
_a, _b = _both(_p, [], frequency=1)
assert _a == _b, "The frequency penalty punished a word that only the prompt used. It counts the written words only."
_a, _b = _both(["the"], ["server", "is", "full", ".", "the"], frequency=1)
assert _a == _b, "The frequency penalty did not see the written words."
for _n in range(12):
    _d, _h = {**OFF, "temperature": 1}, ["the"]
    assert choose(_h, [], _d, dice(_n)) == _reference(_h, [], _d, dice(_n)), "The pick does not follow the request's dice. Call roll() once and hand its number to pick."
</script>
<div data-hint>Repetition: prompt and answer together. The other two: the answer only. <code>roll</code> is a function.</div>
<div data-hint><code>prompt + written</code>, <code>written</code>, <code>roll()</code></div>
</py-cell>

The same seed gives the same line twice. This is a complete sampler: every dial in it is also a field of a vLLM request.

## Break it

<break-it id="b1">

**Experiment 1: the order number.** An assistant must repeat an order number from the prompt: `4417`. For each digit the model is right, but not by much: the right digit has the score 3.0, the next higher digit 2.6, all others 0. (We made these scores up, so that you can check each step.) Somebody set the repetition penalty to 1.2 "against loops".

<predict-q id="b1-p" kind="choice">

What does the assistant write?

- `4417`. The model knows the right digit each time
- `4517`. Only the second 4 is a repeat
- <span data-correct>`5528` or something like it. All the digits are in the prompt</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a penalty meets a number" uses="word_dials">
<script type="text/x-python" data-part="starter">
def copy_number(number, penalty, prompt_counts=True):
    out = ""
    for d in number:
        scores = {x: 0.0 for x in "0123456789"}
        scores[d], scores[str((int(d) + 1) % 10)] = 3.0, 2.6
        seen = number + out if prompt_counts else out
        out += ranked(repetition_penalty(scores, seen, penalty))[0]
    return out

for penalty in (1, 1.05, 1.2):
    print(penalty, " prompt counts:", copy_number("4417", penalty), "  answer only:", copy_number("4417", penalty, False))
</script>
</py-cell>

<div slot="why">

**`5428`.** 3.0 ÷ 1.2 = 2.5, and that is less than 2.6. Three of four digits are wrong. The third choice was the closest. The second place even has a `4` again: by then the 5 was written too, so both candidates were punished and the 4 won.

If only the answer counts, the result is `4517`: one wrong digit, and it looks like a perfectly good order number. With 1.05 all is well here, because the lead was large enough.

Numbers, ids, code and JSON live from exact repeats. So keep penalties off for them, and treat a penalty as a repair for loops, not as a default. Hugging Face's class has the switch from this experiment. It is called `prompt_ignore_length`.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one box of dice for everybody.** Our server answers two requests in turns, one word each. To save memory, someone gave the server a single random generator, started with the seed 7. Request A also sends the seed 7.

<predict-q id="b2-p" kind="choice">

A gets a certain answer when it is alone. Then B arrives at the same time. What happens to A's answer?

- Nothing. A's prompt, settings and seed are the same
- <span data-correct>It changes. B takes every second roll</span>
- A gets B's answer

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · who rolled?" uses="word_dials">
<script type="text/x-python" data-part="starter">
def serve(requests, n, shared):
    one_box = dice(7)
    boxes = [one_box if shared else dice(r["seed"]) for r in requests]
    written = [[] for _ in requests]
    for _ in range(n):
        for r, roll, w in zip(requests, boxes, written):
            w.append(choose(r["prompt"], w, {**OFF, **r}, roll))
    return " ".join(written[0])                          # the answer of the first request

A = {"prompt": ["the"], "temperature": 1, "min_p": 0.1, "seed": 7}
B = {"prompt": ["is"], "temperature": 1, "min_p": 0.1, "seed": 3}
for shared in (True, False):
    print("shared dice" if shared else "own dice")
    print("   A alone: ", serve([A], 8, shared))
    print("   A with B:", serve([A, B], 8, shared))
</script>
</py-cell>

<div slot="why">

With shared dice A gets `server . the disk is full …` alone and `server . the server is down …` with company. The first word is the same roll. The next two agree by luck: A got other numbers, and they fell on the same words. A bug that shows up only under load, and not always.

With its own dice A's answer does not depend on B. That is what "seed per request" means, and it is state that a server must keep for each conversation. If a request is moved to another machine in the middle, its dice must move too. Go deeper shows a way to need no state at all.

</div>
</break-it>

## In real models

**The same stages, in another order.** This is what we read in the three projects on 26 December 2026:

| Project | Order |
|---|---|
| Hugging Face Transformers | repetition penalty and other rules, temperature, top-k, top-p, min-p |
| vLLM (GPU sampler) | logit bias, penalties, forbidden words, temperature, min-p, top-k and top-p |
| llama.cpp server | penalties, DRY, further cuts, top-k, top-p, min-p, …, temperature last |

(A logit bias is a number added to a chosen token's score.) A comment in vLLM's code explains why its list is ordered: "bias adds, penalties scale, so the two do not commute". Check it: a score 2, a bias of 1, a penalty of 1.25. Bias first gives 3 ÷ 1.25 = 2.4. Penalty first gives 1.6 + 1 = 2.6.

**The model brings its own settings.** Many model folders contain a file `generation_config.json`. The one of Qwen2.5-7B-Instruct says:

```json
"do_sample": true, "repetition_penalty": 1.05,
"temperature": 0.7, "top_p": 0.8, "top_k": 20
```

vLLM applies this file by default. Its documentation says "the default values of certain sampling parameters can be overridden by those recommended by the model creator". So you start the server, send a request with no settings, and a repetition penalty of 1.05 is at work. To get vLLM's own defaults, start with `--generation-config vllm`.

**Where each part lives**

| Layer | What it holds |
|---|---|
| Model folder | recommended defaults (`generation_config.json`) |
| Server start | which defaults win, for all users |
| Request | temperature, cuts, penalties, seed |
| Engine, next to the model | the stages themselves, and per request: word counts and dice |
| Your code | which settings go with which task, and the log |

<figure class="hand-note">
<svg viewBox="0 0 440 206" role="img" aria-label="Three layers of settings. The request wins over the model folder, the model folder wins over the server's own defaults. Log the result, not the request.">
  <text x="14" y="36" font-size="20">request</text>
  <text x="150" y="36" font-size="18">wins, if it sent the field</text>
  <text x="14" y="76" font-size="20">model folder</text>
  <text x="150" y="76" font-size="18">wins over the server</text>
  <text x="14" y="116" font-size="20">server</text>
  <text x="150" y="116" font-size="18">the rest</text>
  <path class="ink" d="M12 128 H400"/>
  <text x="14" y="160" font-size="20">= what really ran</text>
  <path class="ink hl" d="M12 170 Q90 177 172 168"/>
  <text x="190" y="160" font-size="18">log this line</text>
  <text x="14" y="194" font-size="16" class="soft">“we sent no settings” does not mean “no settings”</text>
</svg>
</figure>

**What to do with this as an engineer**

1. Log the settings that were *used*, after all layers, with the model's name.
2. Keep one profile per task: numbers, code and JSON without penalties, free text with whatever you measured.
3. A loop in production? First look for the cause: a wrong chat template, a missing end token, greedy picking. Then try a small frequency penalty, and read what it does to full stops.

On many hosted models you cannot set these fields at all. [The first lesson](#/l/0-start/sampling~in-real-models) lists what each vendor allows.

## Go deeper

### Three layers, one result

You have the server's defaults, the model's file and the request. Later layers win, but only for fields that were really sent. In JSON a field that was not set often arrives as `null`, in Python `None`. And 0 is a real value: temperature 0 means greedy.

<py-cell id="d1-layers" title="Exercise · which settings ran?">
<script type="text/x-python" data-part="starter">
SERVER = {"temperature": 1.0, "top_k": 0, "top_p": 1.0, "min_p": 0.0, "repetition_penalty": 1.0}
QWEN = {"do_sample": True, "repetition_penalty": 1.05, "temperature": 0.7, "top_p": 0.8, "top_k": 20}

def resolve(server, model_file, request):
    """The settings that really run. A field that is None was not sent. Unknown fields are left out."""
    result = dict(server)
    for layer in (model_file, request):
        for name, value in layer.items():
            if ____:
                result[name] = value
    return result

print("no settings sent:", resolve(SERVER, QWEN, {}))
print("greedy:          ", resolve(SERVER, QWEN, {"temperature": 0, "top_p": None}))
</script>
<script type="text/x-python" data-part="solution">
SERVER = {"temperature": 1.0, "top_k": 0, "top_p": 1.0, "min_p": 0.0, "repetition_penalty": 1.0}
QWEN = {"do_sample": True, "repetition_penalty": 1.05, "temperature": 0.7, "top_p": 0.8, "top_k": 20}

def resolve(server, model_file, request):
    """The settings that really run. A field that is None was not sent. Unknown fields are left out."""
    result = dict(server)
    for layer in (model_file, request):
        for name, value in layer.items():
            if name in server and value is not None:
                result[name] = value
    return result

print("no settings sent:", resolve(SERVER, QWEN, {}))
print("greedy:          ", resolve(SERVER, QWEN, {"temperature": 0, "top_p": None}))
</script>
<script type="text/x-python" data-part="check">
_r = resolve(SERVER, QWEN, {"temperature": 0, "top_k": 0, "top_p": None})
assert _r["temperature"] != 0.7, "The request asked for temperature 0 and got the model's 0.7. In Python 0 counts as false: test for None, not for truth."
assert _r["top_p"] is not None, "top_p was sent as null and replaced a real value. None means: not sent."
assert "do_sample" not in _r, "do_sample is not a field of this server. Take only names that the server knows."
assert _r == {"temperature": 0, "top_k": 0, "top_p": 0.8, "min_p": 0.0, "repetition_penalty": 1.05}, f"Not the expected settings: {_r}"
assert SERVER["temperature"] == 1.0, "You changed the server's defaults for all later requests."
</script>
<div data-hint>Two conditions: the server knows the name, and a value was sent.</div>
<div data-hint><code>name in server and value is not None</code></div>
</py-cell>

Look at the greedy line. The repetition penalty of 1.05 is still there. A penalty acts on scores before the pick, so it changes greedy answers too. If you compare two servers "at temperature 0" and the texts differ, compare this field first.

The careless version of the test is `if value:`. It drops every 0, so a request for greedy picking runs at 0.7, with status 200.

### How strong is 1.05?

Subtracting is easy to judge. A frequency penalty of 0.5 multiplies a word's odds against its rivals by exp(−0.5) = 0.61 for each use. After five uses it is exp(−2.5) = 0.08.

Dividing is different: the effect depends on how large the score is.

| Score | ÷ 1.05 | Loss | Odds are multiplied by |
|---|---|---|---|
| 2 | 1.905 | 0.095 | 0.91 |
| 20 | 19.048 | 0.952 | 0.39 |

[[Softmax|softmax]] sees only the gaps between scores. Add 18 to every score and the probabilities stay the same. The repetition penalty does not stay the same: its effect was 0.91 and is now 0.39. So a value that worked for one model can be far too strong or useless for another, whose scores lie elsewhere. And near a score of 0 the penalty does nothing at all.

The recipe comes from the CTRL paper (2019). It works by "discounting the scores of previously generated tokens". The authors found that greedy picking with θ of about 1.2 "yields a good balance between truthful generation and lack of repetition", for their model. Its formula only divides. The case for negative scores was added in the implementations: you find it in Transformers and in llama.cpp.

### Longer memories: n-grams and DRY

All three penalties look at single tokens. But the thing you dislike is usually a repeated *phrase*.

- **No repeated n-grams** (`no_repeat_ngram_size` in Transformers). An [[n-gram]] is n tokens in a row. With size 3 a token is forbidden if it would complete three tokens that already occurred. It is a hard ban, so a name of three tokens can appear only once.
- **DRY**, "Don't Repeat Yourself", in llama.cpp. It finds how long the current repeat already is and subtracts `multiplier × base ^ (length − allowed length)`. Short repeats are free. With the documented base 1.75 and allowed length 2, a multiplier of 1 gives a repeat of 5 tokens a penalty of 1.75³ = 5.4. It is off by default.

### Dice without state

In Experiment 2 each request needed its own generator, and the generator had to be kept. There is another way: compute each random number from the seed, the position and the token. Then nothing needs to be stored. Any machine that knows seed and position rolls the same number.

For that, vLLM uses a neat trick. Give each word its own random number `u` between 0 and 1. Add the **[[Gumbel noise|gumbel-noise]]** `−log(−log(u))` to its score. Then take the highest. No softmax, no slices. The claim: each word wins with exactly its softmax probability.

Why? Let word i have the score s. The highest `s − log(−log u)` belongs to the *smallest* value of `−log(u) / exp(s)`. Picture `−log(u)` as a waiting time: random, on average 1. Dividing by exp(s) makes the word arrive exp(s) times as fast. Several such arrivals race. In such a race the chance to be first is your speed divided by the sum of all speeds: `exp(s) / sum of exp`. That is softmax.

<py-cell id="d2-gumbel" title="Exercise · roll without a box" uses="word_dials">
<script type="text/x-python" data-part="starter">
import random

def u_at(seed, position, word):
    """A number between 0 and 1 that depends on these three things and on nothing else."""
    return random.Random(f"{seed}/{position}/{word}").random()

def gumbel_pick(scores, seed, position):
    noisy = {w: s + ____ for w, s in scores.items()}
    return max(noisy, key=noisy.get)

scores = {"server": 1.41, "disk": 0.74, "team": 0.74, "log": 0.10}
picks = [gumbel_pick(scores, 7, position) for position in range(3000)]
for w, p in softmax(scores).items():
    print(f"{w:7} softmax {p:.3f}   won {picks.count(w) / 3000:.3f}")
</script>
<script type="text/x-python" data-part="solution">
import random

def u_at(seed, position, word):
    """A number between 0 and 1 that depends on these three things and on nothing else."""
    return random.Random(f"{seed}/{position}/{word}").random()

def gumbel_pick(scores, seed, position):
    noisy = {w: s - math.log(-math.log(u_at(seed, position, w))) for w, s in scores.items()}
    return max(noisy, key=noisy.get)

scores = {"server": 1.41, "disk": 0.74, "team": 0.74, "log": 0.10}
picks = [gumbel_pick(scores, 7, position) for position in range(3000)]
for w, p in softmax(scores).items():
    print(f"{w:7} softmax {p:.3f}   won {picks.count(w) / 3000:.3f}")
</script>
<script type="text/x-python" data-part="check">
_share = {w: picks.count(w) / 3000 for w in scores}
_want = softmax(scores)
assert len(set(picks)) > 1, "The same word won every time. Is the noise different for each word and position?"
_far = max(scores, key=lambda w: abs(_share[w] - _want[w]))
assert abs(_share[_far] - _want[_far]) < 0.03, f"{_far!r} won {_share[_far]:.0%} of the picks, softmax gives it {_want[_far]:.0%}. The noise is -log(-log(u)): two logs, two minus signs, and one u per word."
assert gumbel_pick(scores, 7, 123) == picks[123], "The pick at position 123 changed when it was asked again. It may depend only on seed, position and word."
</script>
<div data-hint><code>u_at(seed, position, w)</code> gives the word's own number.</div>
<div data-hint><code>-math.log(-math.log(u_at(seed, position, w)))</code></div>
</py-cell>

The shares agree to about one point in 100 over 3,000 picks. In vLLM's code the noise is made from `seed`, `pos` and the token's number, and a comment gives a second reason for it: this "is what lets a draft and its verification agree". You meet that in [speculative decoding](#/l/7-inference/speculative-decoding).

### What a seed does not promise

A seed fixes the *dice*. The scores must be the same too, down to the last digit that matters. They depend on the hardware, on the library version, and on how many other requests are in the same pass, because the additions happen in another order.

vLLM says it plainly: it "does not guarantee the reproducibility of the results by default, for the sake of performance". It offers a mode called batch invariance, in beta when we read it, that makes the output "independent of the batch size or the order of requests in a batch". Even then the promise holds only for "the same hardware and the same vLLM version".

Two smaller facts from its code. A request for `n` answers with one seed gives the children the seeds `seed`, `seed + 1`, and so on, or all answers would be the same. And one request with a seed of its own keeps its whole batch away from a fused sampler that the other requests could have used. So seeds are not free. Send them in tests, not in every production request.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Wrong digit in ids, broken brackets | A penalty on text that must repeat | Print the settings that ran. Set all penalties to neutral |
| A penalty makes repeats more likely | Negative scores were divided | Feed one negative score by hand |
| `temperature: 0` gives different answers each time | 0 was treated as "not set" | Log the resolved settings |
| Same model, two servers, other text at temperature 0 | One of them applies `generation_config.json` | Compare the repetition penalty |
| Same seed, other answer, only under load | Shared dice, or scores that differ with the batch | Greedy under load: if that differs too, it is the scores |
| Penalty has no visible effect | 1.0 is neutral for repetition, 0 for the other two | Somebody used one scale for both |
| Long answers drift into odd words | The frequency penalty grows with length | Read the *end* of long answers |

About the last row of settings: documentation can disagree with itself. The llama.cpp README we read gives 1.00 as the default of `--repeat-penalty` in one table and 1.1 for `repeat_penalty` in another place. Ask the running server, not the README.

### Harder exercises

1. Add `repeat_last_n` to `repetition_penalty`: only the last n words count. Does a window of 5 break the loop for ever? (llama.cpp uses 64 by default.)
2. Write `no_repeat_ngram(scores, history, n)`. Test it on the loop with n = 3.
3. Put `count_penalties` *after* the temperature. At temperature 0.5, how much stronger or weaker does the penalty become? (Before: the penalty is divided by 0.5 too, so it counts double. After: it counts once.)

### Interview questions

**Repetition, presence and frequency penalty: what is the difference?** Repetition divides positive scores and multiplies negative ones, once per seen token. Presence subtracts a constant once. Frequency subtracts per use, so only it keeps growing inside a loop.

**Why can a repetition penalty damage structured output?** Correct JSON, code and ids repeat tokens. The penalty lowers exactly those. If the lead is small, a wrong token wins, and the result can still look valid.

**The same request at temperature 0 gives different text on two servers. Name three causes.** Different defaults from the model folder (a repetition penalty acts on greedy too), a different order of stages, and scores that differ in the last digits through hardware or batching.

**How do you give each request in a batch reproducible randomness?** One generator per request, or numbers computed from seed, position and token. Never one generator for the batch. And say that equal scores are a condition.

**Why do samplers cut by setting scores to minus infinity?** Then every stage takes scores and returns scores. The stages can be put in any order, and one softmax at the end shares out the rest.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why does a repetition penalty multiply negative scores and divide positive ones?

<div slot="answer">

Both make the score lower. Dividing a negative number by 1.2 brings it closer to 0, so the word would become more likely.

</div>
</recall-q>
<recall-q id="r2">

A server uses one random generator for all requests. What does a user with a fixed seed notice?

<div slot="answer">

Their answer changes when other requests run at the same time, because those take rolls in between. Each request needs its own dice.

</div>
</recall-q>
<recall-q id="r3">

You send no sampling settings to a vLLM server. Which settings run?

<div slot="answer">

Those from the model folder's `generation_config.json`, if it has one, and vLLM's defaults for the rest. Start with `--generation-config vllm` to ignore the file.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="hf-logits-process,hf-generation-strategies,ctrl-paper,llamacpp-server-sampling,vllm-reproducibility"></res-list>
