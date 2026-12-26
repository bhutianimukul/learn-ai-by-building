---
id: 3-transformer/training-microgpt
title: Training microgpt
build: Your GPT learns to write names. The exercises, the training step, the loop, and a loss curve that you can read.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["softmax", "slope-by-nudging"]
widget: training-microgpt
sources:
  - Karpathy, microgpt.py | https://gist.github.com/karpathy/8627fe009c40f57531cb18360106ce95 | opened 2026-12-26
  - Karpathy, microgpt, the explainer post | https://karpathy.github.io/2026/02/12/microgpt/ | 2026-02-12
  - Karpathy, nanoGPT, README | https://github.com/karpathy/nanoGPT | opened 2026-12-26
---

The GPT of the [last lesson](#/l/3-transformer/assembling-a-gpt) has 4,080 random numbers and knows nothing. After `.mi` it finds `b` the best next letter. Now it learns. In a few seconds, on this page, it goes from noise to names such as `neleth` and `emilis`.

You know the ingredients: [the loss](#/l/1-neural-networks/entropy-and-cross-entropy), [backpropagation](#/l/1-neural-networks/backprop-build-micrograd-1), [Adam](#/l/5-training/adamw). New today is how they fit around a GPT, and the skill you need most in practice: reading the curve.

### What runs on this page, and what does not

Three kinds of numbers appear below. They come from the same model and the same names.

- **The board in Play** trains the whole model in your browser: 2,000 steps, in JavaScript. The same code took 2 to 4 seconds in Node.js on our machine. We have not timed it in a browser.
- **The Python cells** train for 40 steps only. Plain Python is slow, and that is enough to see the loss fall.
- **The long run in Python** did the same 2,000 steps on our machine, in about a minute. Its 4,080 numbers are stored with the site, and Step 4 loads them. When we use them we say "the stored model".

The names are the made-up ones of [module 2](#/l/2-language-models/bigram-model), written by a small program with one rule: all vowels of a name are bright (`e i`) or all are dark (`a o u`). 800 names are for training. 200 are [held out](#/l/1-neural-networks/overfitting-and-splits): the model never learns from them.

## Predict

The name `vime` is one text. The model reads it with the start dot in front, and predicts at every place.

<predict-q id="p-count" kind="number" answer="5">

How many predictions can it learn from in this one name?

<div slot="reveal">

**5.** After `.` comes `v`, after `.v` comes `i`, after `.vi` comes `m`, after `.vim` comes `e`, and after `.vime` comes the end dot.

All five are computed in one forward pass. That is a main reason why this design won: a text of 1,000 tokens is 1,000 exercises at once.

</div>
</predict-q>

## Play

Press **Train**. The white line is the loss on the names it learns from, the yellow line on the 200 names it never sees.

1. Train with 800 names and rate 0.01. How far does each line fall?
2. Now 40 names. What do the two lines do?
3. Back to 800, with rate 0.001 and then 0.1. Which run ends lowest?

<gpt-trainer id="board"></gpt-trainer>

This picture is a [[loss curve|loss-curve]]. With 800 names and rate 0.01 both lines end low, the yellow one at 1.64. With 40 names the white line falls to about 0.6, and the yellow one *climbs* to 4.8, far above where it began. With the other two rates the yellow line ends at about 1.8: too small a step gets less far in the same time, and too large a one jumps about.

The player takes the model from the board, in the state it is in now, and does one more step on one name.

<flow-player flow="one-training-step" input-from="#board" title="One training step"></flow-player>

## The idea

### The answer is the text itself

Nobody labels anything. The exercise is the text, and the answer is the same text, moved by one:

```
reads       .  v  i  m  e
should say  v  i  m  e  .
```

This is the only "teaching" a GPT gets before it is made into an assistant. For engineers: it is a test suite that writes itself from the logs.

### One step

1. **Forward.** Take a few names, 4 here: a [[mini-batch]]. Get the shares for every place.
2. **Loss.** At each place, −log of the share that the right letter got. The mean of all places is the loss.
3. **Backward.** For each of the 4,080 numbers: its slope, how the loss changes when this number grows.
4. **Step.** Adam moves every number a little against its slope.

Then the next 4 names. One round through all 800 is an [[epoch]]: 200 steps. The board does ten.

<figure class="hand-note">
<svg viewBox="0 0 440 214" role="img" aria-label="A loop: forward, loss, backward, step, and again with the next four names.">
  <text x="24" y="56" font-size="21">forward</text>
  <path class="ink" d="M104 50 L206 50 M196 44 L208 50 L196 56"/>
  <text x="218" y="56" font-size="21">loss</text>
  <path class="ink" d="M238 68 L238 112 M232 102 L238 114 L244 102"/>
  <text x="200" y="140" font-size="21">backward</text>
  <path class="ink" d="M192 134 L92 134 M102 128 L90 134 L102 140"/>
  <text x="36" y="140" font-size="21">step</text>
  <path class="ink" d="M54 116 L54 70 M48 80 L54 68 L60 80"/>
  <path class="ink hl" d="M32 149 Q54 155 80 148"/>
  <text x="300" y="56" font-size="17" class="soft">one number</text>
  <text x="300" y="140" font-size="17" class="soft">4,080 slopes</text>
  <text x="24" y="192" font-size="18">next 4 names. 2,000 times.</text>
</svg>
</figure>

### The way back through a GPT

The backward pass visits the same parts in the opposite order: U, norm, block 2, block 1, E and P. You have built nearly all of it. The blame at the exit is [what it said minus what happened](#/l/2-language-models/mlp-language-model). Every matrix hands blame back like in [an MLP](#/l/1-neural-networks/backprop-build-micrograd-2). The [plus](#/l/3-transformer/residuals-and-layernorm) passes it on unchanged. The only new piece is the blame through attention's shares, and you build it in Go deeper.

Karpathy's microgpt lets a small [[autograd]] engine do this, with one Python object for every single number it computes. We wrote the backward pass by hand for whole rows instead, because it is much faster in plain Python.

<predict-q id="i-first" kind="choice">

An untrained model, 20 symbols. Which first loss tells you that all is well?

- 0
- About 1.6
- <span data-correct>About 3</span>
- About 20

<div slot="reveal">

**About 3.** Everybody gets 1/20, and −log(1/20) = 2.996. Ours starts at 2.997 on the held-out names. Look at this number before you look at any other. A first loss far *below* it, such as 1, is bad news too: a model that has learned nothing cannot honestly beat even shares. Suspect a bug: the loss is computed wrongly, the model is not really new, or it can see the answer.

</div>
</predict-q>

## Code along

Loaded in every cell: `new_gpt()`, the names in `TRAIN` and `HELD`, and `batch_slopes(model, names)`, which does steps 1 to 3 and returns the loss and the slopes.

### Step 1: make the exercises

<py-cell id="s1-example" title="Step 1 · the same text, one later" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt">
<script type="text/x-python" data-part="starter">
def example(name):
    """(the ids the model reads, the ids it should say)"""
    ids = encode("." + name + ".")
    return ____, ____

reads, says = example("vime")
for r, s in zip(reads, says):
    print(f"reads {SYMBOLS[r]}  should say {SYMBOLS[s]}")
</script>
<script type="text/x-python" data-part="solution">
def example(name):
    """(the ids the model reads, the ids it should say)"""
    ids = encode("." + name + ".")
    return ids[:-1], ids[1:]

reads, says = example("vime")
for r, s in zip(reads, says):
    print(f"reads {SYMBOLS[r]}  should say {SYMBOLS[s]}")
</script>
<script type="text/x-python" data-part="check">
_r, _s = example("lo")
_t = lambda ids: "".join(SYMBOLS[i] for i in ids)
assert _t(_r) != _t(_s), f"It reads {_t(_r)!r} and should say {_t(_s)!r}: the same letters. It would learn to repeat what it sees. Move the answer by one."
assert len(_r) == len(_s), f"Each place needs one answer. You have {len(_r)} places and {len(_s)} answers."
assert (_t(_r), _t(_s)) == (".lo", "lo."), f"For 'lo' it should read '.lo' and say 'lo.'. Yours: {_t(_r)!r} and {_t(_s)!r}."
</script>
<div data-hint>All but the last, and all but the first.</div>
<div data-hint><code>ids[:-1], ids[1:]</code></div>
</py-cell>

### Step 2: do not trust the slopes, test them

A backward pass with a mistake raises no error. The model just learns badly. So check it: nudge one number up and down, and see how the loss moves. This is a [[gradient check|gradient-check]].

<py-cell id="s2-check" title="Step 2 · nudge a few of the 4,080" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt">
<script type="text/x-python" data-part="starter">
def nudged(model, table, i, j, names, e=1e-5):
    """How the loss moves when the number table[i][j] grows. Leaves the model as it was."""
    keep = table[i][j]
    table[i][j] = keep + e
    up = batch_slopes(model, names)[0]
    table[i][j] = keep - e
    down = batch_slopes(model, names)[0]
    ____
    return ____

model = new_gpt()
loss, slopes = batch_slopes(model, TRAIN[:2])
print("loss", round(loss, 3))
for name in ("Q", "O", "keys"):
    table, by_formula = model["blocks"][0][name], slopes["blocks"][0][name]
    print(f"block 1, {name:5} formula {by_formula[1][5]:+.6f}   nudged {nudged(model, table, 1, 5, TRAIN[:2]):+.6f}")
</script>
<script type="text/x-python" data-part="solution">
def nudged(model, table, i, j, names, e=1e-5):
    """How the loss moves when the number table[i][j] grows. Leaves the model as it was."""
    keep = table[i][j]
    table[i][j] = keep + e
    up = batch_slopes(model, names)[0]
    table[i][j] = keep - e
    down = batch_slopes(model, names)[0]
    table[i][j] = keep
    return (up - down) / (2 * e)

model = new_gpt()
loss, slopes = batch_slopes(model, TRAIN[:2])
print("loss", round(loss, 3))
for name in ("Q", "O", "keys"):
    table, by_formula = model["blocks"][0][name], slopes["blocks"][0][name]
    print(f"block 1, {name:5} formula {by_formula[1][5]:+.6f}   nudged {nudged(model, table, 1, 5, TRAIN[:2]):+.6f}")
</script>
<script type="text/x-python" data-part="check">
_m = new_gpt(seed=2)
_before = _m["U"][3][4]
_l, _s = batch_slopes(_m, ["sol"])
_n = nudged(_m, _m["U"], 3, 4, ["sol"])
assert _m["U"][3][4] == _before, "The model is not as it was before. Put the number back: table[i][j] = keep."
assert abs(_n - 2 * _s["U"][3][4]) > 1e-7, "Your slope is twice too large. The two runs are 2 * e apart."
assert abs(_n - _s["U"][3][4]) < 1e-7, f"The formula says {_s['U'][3][4]:+.6f}, you say {_n:+.6f}. The slope is (up - down) / (2 * e)."
</script>
<div data-hint>First repair the model, then compute the slope from <code>up</code> and <code>down</code>.</div>
<div data-hint><code>table[i][j] = keep</code> and <code>(up - down) / (2 * e)</code></div>
</py-cell>

They agree. Nudging all 4,080 numbers this way would take 8,160 loss computations for one single step. The backward pass gives all slopes in one go.

### Step 3: the training loop

`adam(model, slopes, memory, rate)` moves all numbers. It needs a memory that lives as long as the training. The rate falls during the run, [as you know it](#/l/1-neural-networks/learning-rate-schedules).

<py-cell id="s3-loop" title="Step 3 · 160 names, 40 steps" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt">
<script type="text/x-python" data-part="starter">
def train(model, names, batch=4, rate=0.01):
    memory, losses = new_memory(model), []
    steps = len(names) // batch
    for n in range(steps):
        few = ____                                  # the next `batch` names
        loss, slopes = ____
        now = rate * (1 - 0.9 * n / steps)          # falls to a tenth
        ____                                        # move all numbers
        losses.append(loss)
    return losses

model = new_gpt()
losses = train(model, TRAIN[:160])
for k in range(0, 40, 10):
    print(f"steps {k + 1:2} to {k + 10:2}: mean loss {sum(losses[k:k + 10]) / 10:.3f}")
</script>
<script type="text/x-python" data-part="solution">
def train(model, names, batch=4, rate=0.01):
    memory, losses = new_memory(model), []
    steps = len(names) // batch
    for n in range(steps):
        few = names[n * batch:(n + 1) * batch]                                  # the next `batch` names
        loss, slopes = batch_slopes(model, few)
        now = rate * (1 - 0.9 * n / steps)          # falls to a tenth
        adam(model, slopes, memory, now)                                        # move all numbers
        losses.append(loss)
    return losses

model = new_gpt()
losses = train(model, TRAIN[:160])
for k in range(0, 40, 10):
    print(f"steps {k + 1:2} to {k + 10:2}: mean loss {sum(losses[k:k + 10]) / 10:.3f}")
</script>
<script type="text/x-python" data-part="check">
_names = ["vime", "sol", "rana", "beth", "mora", "tir"]
_m, _ref, _mem, _want = new_gpt(d=6, heads=2, layers=1), new_gpt(d=6, heads=2, layers=1), None, []
_mem = new_memory(_ref)
for _n in range(3):
    _l, _s = batch_slopes(_ref, _names[2 * _n:2 * _n + 2])
    adam(_ref, _s, _mem, 0.05 * (1 - 0.9 * _n / 3))
    _want.append(_l)
_got = train(_m, _names, batch=2, rate=0.05)
_same = lambda a, b: abs(a - b) < 1e-9
assert len(_got) == 3, f"6 names in batches of 2 are 3 steps. Yours: {len(_got)}."
assert tables(_m) != tables(new_gpt(d=6, heads=2, layers=1)), "The model has not changed. Call adam(...) in every step."
assert _same(_got[0], _want[0]), f"The first loss should be {_want[0]:.4f}, from the first 2 names. Yours: {_got[0]:.4f}. Which names are in `few`?"
_l0 = batch_slopes(new_gpt(d=6, heads=2, layers=1), _names[:2])[0]
assert all(_same(a, b) for a, b in zip(_got, _want)), f"The first step is right, a later one differs: {[round(v, 4) for v in _got]} instead of {[round(v, 4) for v in _want]}. Does every step take the NEXT names, the same `memory`, and the rate `now`?"
</script>
<div data-hint>Step n takes the names from <code>n * batch</code> up to <code>(n + 1) * batch</code>.</div>
<div data-hint><code>batch_slopes(model, few)</code>, then <code>adam(model, slopes, memory, now)</code></div>
</py-cell>

From 2.838 in the first ten steps to 2.551 in the last ten. It has begun to learn which letters are common. Not much more: 160 names is a fifth of one epoch.

### Step 4: grade the long run

Now load the stored model, after 2,000 steps. The grade is the mean loss on the 200 held-out names. Write it.

<py-cell id="s4-grade" title="Step 4 · names it has never seen" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt,micro_gpt_weights">
<script type="text/x-python" data-part="starter">
def names_loss(model, names):
    """The mean of -log(share of the right symbol), over all places of all names."""
    total = places = 0
    for name in names:
        reads, says = example(name)
        for row, answer in zip(gpt(model, reads), says):
            total += ____
            places += 1
    return total / places

stored = trained_gpt()
for title, model in (("untrained", new_gpt()), ("stored", stored)):
    loss = names_loss(model, HELD)
    print(f"{title:9} held-out loss {loss:.3f}, perplexity {math.exp(loss):.2f}")
for text in (".mell", ".moll"):
    p = next_letter(stored, text)
    print(f"after {text}: e or i {p['e'] + p['i']:.0%}, a, o or u {p['a'] + p['o'] + p['u']:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def names_loss(model, names):
    """The mean of -log(share of the right symbol), over all places of all names."""
    total = places = 0
    for name in names:
        reads, says = example(name)
        for row, answer in zip(gpt(model, reads), says):
            total += -math.log(softmax(row)[answer])
            places += 1
    return total / places

stored = trained_gpt()
for title, model in (("untrained", new_gpt()), ("stored", stored)):
    loss = names_loss(model, HELD)
    print(f"{title:9} held-out loss {loss:.3f}, perplexity {math.exp(loss):.2f}")
for text in (".mell", ".moll"):
    p = next_letter(stored, text)
    print(f"after {text}: e or i {p['e'] + p['i']:.0%}, a, o or u {p['a'] + p['o'] + p['u']:.0%}")
</script>
<script type="text/x-python" data-part="check">
_g = names_loss(new_gpt(), ["sol"])
assert _g > 0, f"A loss is never negative. Yours is {_g:.3f}. The log of a share is below 0, so put a minus in front."
_l = batch_slopes(new_gpt(), ["sol"])[0]
assert abs(_g - _l) < 1e-9, f"For 'sol' and the untrained model the loss is {_l:.4f}. Yours: {_g:.4f}. Softmax the row, take the share of `answer`, then -math.log."
</script>
<div data-hint><code>row</code> holds 20 scores. Which function turns them into shares?</div>
<div data-hint><code>-math.log(softmax(row)[answer])</code></div>
</py-cell>

**1.642.** The same 200 names graded your older models:

| model | held-out loss | perplexity |
|---|---|---|
| knows nothing | 2.996 | 20 |
| [table, one letter back](#/l/2-language-models/perplexity) | 1.972 | 7.18 |
| [MLP, three letters back](#/l/2-language-models/mlp-language-model) | 1.778 | 5.92 |
| this GPT | **1.642** | **5.17** |

And it found the rule of the list. After `.mell` it gives bright vowels 97%, after `.moll` dark ones 98%. Between the vowels stand two letters that say nothing about it. Nobody told the model that vowels exist.

Be fair when you compare. This GPT has 4,080 numbers, more than the MLP, and had more training. The table says that our GPT is better at these names, not that the design alone is the reason.

## Break it

<break-it id="b1">

**Experiment 1: forget the shift.** The answer is now the *same* letter that the model reads: reads `.vime`, should say `.vime`. All shapes fit. We train both versions on 120 names.

<predict-q id="b1-p" kind="choice">

What does the training loss of the wrong version do?

- It stays near 3
- It falls more slowly than the right one
- <span data-correct>It falls further than the right one</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a wonderful loss" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt">
<script type="text/x-python" data-part="starter">
right = example
wrong = lambda name: (encode("." + name), encode("." + name))
for title, exercise in (("shifted", right), ("not shifted", wrong)):
    example = exercise
    model = new_gpt()
    losses = train(model, TRAIN[:120])
    example = right                                          # the grade always asks for the NEXT letter
    print(f"{title:12} training says {sum(losses[-5:]) / 5:.3f}   the real job: {names_loss(model, HELD[:50]):.3f}")
</script>
</py-cell>

<div slot="why">

**The wrong version reports 1.978, the right one 2.613.** And at the real job, the next letter, the wrong one scores 3.162: worse than knowing nothing (2.996).

Repeating what you see is an easy exercise, so the loss falls fast. A forgotten mask gives the same picture. The rule: **a loss that is too good is a bug report.** Grade with code that does not share the mistake. Here `names_loss` asked the right question.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: four names.** We give the same 4 names 40 times. The model has 4,080 numbers for 29 letters and dots.

<predict-q id="b2-p" kind="choice">

The untrained model has 2.993 on held-out names. What is it after this training?

- Lower: it has learned something about names
- About the same
- <span data-correct>Higher: worse than untrained</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · learned by heart" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt">
<script type="text/x-python" data-part="starter">
few = TRAIN[:4]
print(few)
model = new_gpt()
print(f"before    these four {names_loss(model, few):.3f}   held out {names_loss(model, HELD[:50]):.3f}")
train(model, few, passes=40, last=1)
print(f"40 steps  these four {names_loss(model, few):.3f}   held out {names_loss(model, HELD[:50]):.3f}")
</script>
</py-cell>

<div slot="why">

**The four names fall to 0.505, the held-out ones rise to 3.669.** The model is now sure about `vime` and `reme`, and confidently wrong about everything else. Confident mistakes cost the most. This is [[overfitting]] in its purest form.

And yet it is the most useful test before a long run. **If a model cannot learn four examples by heart, something is broken**: the slopes, the rate, or the exercises. It costs seconds. Do it first.

What counts as passed? The loss on the four must fall far below the best that is possible on unseen names, 1.580 here (see Go deeper), because only learning by heart gets there. Ours reaches 0.505. It cannot reach 0: after the start dot, nothing says which of the four names comes.

</div>
</break-it>

## In real models

**microgpt.** Karpathy's file has the same four steps, with one name per step, 1,000 steps and a rate that falls to 0. His model has 4,192 numbers and reads 32,000 real names. The post says that the loss goes from about 3.3 to about 2.37 and that it takes "about 1 minute" on his laptop. Do not compare 2.37 with our 1.642: other names, 27 symbols instead of 20.

**nanoGPT.** Two runs from its README show the way up:

| | Characters of Shakespeare | GPT-2 small again |
|---|---|---|
| model | 6 blocks, d = 384 | 12 blocks, d = 768 |
| machine | one A100 GPU | eight A100 GPUs |
| time | about 3 minutes | about 4 days |
| loss | 1.4697 on held-out text | about 2.85 |

The two losses cannot be compared either: one counts characters, the other tokens out of 50,257.

**What changes at scale is around the loop, not in it.** Many texts go through at once, on many GPUs, with numbers of 16 bits. The run is saved again and again, because machines fail: a [[checkpoint]] with the weights *and* Adam's memory.

<figure class="hand-note">
<svg viewBox="0 0 440 214" role="img" aria-label="Three small loss curves. Both lines fall: go on. The held-out line turns up: stop, more data. A loss far too low at once: a bug.">
  <path class="ink" d="M20 20 L20 110 L130 110 M22 30 Q44 88 128 96"/>
  <path class="ink hl" d="M22 28 Q50 78 128 86"/>
  <text x="26" y="140" font-size="18">both fall</text>
  <text x="26" y="164" font-size="17" class="soft">go on</text>
  <path class="ink" d="M166 20 L166 110 L276 110 M168 30 Q188 98 274 104"/>
  <path class="ink hl" d="M168 28 Q196 92 274 34"/>
  <text x="166" y="140" font-size="18">one turns up</text>
  <text x="166" y="164" font-size="17" class="soft">stop. more data</text>
  <path class="ink no" d="M314 24 L322 104 L422 107"/>
  <path class="ink" d="M312 20 L312 110 L422 110"/>
  <text x="312" y="140" font-size="18">too good</text>
  <text x="312" y="164" font-size="17" class="soft">look for the bug</text>
  <text x="20" y="200" font-size="17" class="soft">yellow: text it never sees</text>
</svg>
</figure>

**In Colab.** The notebook has the same model in PyTorch, where `loss.backward()` replaces our hand-written pass, and the same list of names. We wrote it but **have not run it**. If a line fails, trust the page.

<colab-link notebook="3-transformer/training-microgpt"></colab-link>

**What to do with this as an engineer**

1. Before a long run: check the first loss against log(vocab), check the slopes if you wrote them, and learn four examples by heart.
2. Always draw two lines. The training line alone cannot show you overfitting.
3. Write down the grade of a simple model first. Without the 1.778 of the MLP, 1.642 would mean nothing.

## Go deeper

### Reading our curve

These are the numbers of the long run in Python, measured every 200 steps, on 200 training names and on the 200 held-out names. An epoch is 200 steps.

| step | learns from | never sees | gap |
|---|---|---|---|
| 200 | 1.936 | 1.989 | 0.053 |
| 400 | 1.789 | 1.835 | 0.046 |
| 600 | 1.767 | 1.838 | 0.071 |
| 800 | 1.724 | 1.809 | 0.085 |
| 1,000 | 1.658 | 1.732 | 0.074 |
| 1,200 | 1.602 | 1.684 | 0.082 |
| 1,600 | 1.561 | 1.644 | 0.083 |
| 2,000 | 1.540 | 1.640 | 0.100 |

The last held-out value is 1.640, and the stored model has 1.642: storing the numbers rounds them a little.

Four things to see:

1. **Most is won early.** The first epoch takes the held-out loss from 2.997 to 1.989. The other nine win 0.35 together.
2. **One bad measurement is not a trend.** At step 600 the held-out loss rose a little, from 1.835 to 1.838. Then it fell for another 1,400 steps.
3. **The gap opens slowly.** The model begins to know its training names. That is normal. The alarm is a held-out line that *rises* for good.
4. **It goes flat at the end.** Partly because the rate falls to a tenth, partly because there is little left to win. How little? That can be computed.

### The best possible loss

In real life nobody knows how good a model could get. Here we do, because a small program wrote the names. It rolls: bright or dark (1/2 each). A start: some consonant with 0.85, spread over 15, or none with 0.15. One or two more syllables (0.6 and 0.4), each with one of 10 middles. For every vowel, one of 2 bright or 3 dark. An end: nothing with 3/8, or one of 5 with 1/8 each.

So the chance of `vime` is `0.5 × 0.85/15 × 1/2 × 0.6 × 1/10 × 1/2 × 3/8` = 0.000159. No model can do better on average than the program itself.

<py-cell id="d1-floor" title="Exercise · the floor under the curve" uses="names_lab">
<script type="text/x-python" data-part="setup">
import math, re
</script>
<script type="text/x-python" data-part="starter">
def name_chance(name):
    """How likely the program is to write exactly this name."""
    start, first, rest, end = re.fullmatch(r"([^aeiou]*)([aeiou])((?:[^aeiou]+[aeiou])+)([^aeiou]*)", name).groups()
    more = len(re.findall("[aeiou]", rest))                             # 1 or 2 more syllables
    vowel = 1 / 2 if first in "ei" else 1 / 3
    p = 0.5 * (0.85 / 15 if start else 0.15)                            # the kind of vowels, then the start
    p *= ____                                                           # all vowels: the first and `more` others
    p *= (0.6 if more == 1 else 0.4) * (1 / 10) ** more                 # how many syllables, and their middles
    return p * (1 / 8 if end else 3 / 8)

def best_loss(names):
    """The mean loss per symbol of the program itself. A name has one symbol more than letters: the end dot."""
    return ____ / sum(len(n) + 1 for n in names)

print(f"vime {name_chance('vime'):.6f}")
print(f"best possible: held out {best_loss(HELD):.3f}, training names {best_loss(TRAIN):.3f}")
</script>
<script type="text/x-python" data-part="solution">
def name_chance(name):
    """How likely the program is to write exactly this name."""
    start, first, rest, end = re.fullmatch(r"([^aeiou]*)([aeiou])((?:[^aeiou]+[aeiou])+)([^aeiou]*)", name).groups()
    more = len(re.findall("[aeiou]", rest))                             # 1 or 2 more syllables
    vowel = 1 / 2 if first in "ei" else 1 / 3
    p = 0.5 * (0.85 / 15 if start else 0.15)                            # the kind of vowels, then the start
    p *= vowel ** (1 + more)                                                           # all vowels: the first and `more` others
    p *= (0.6 if more == 1 else 0.4) * (1 / 10) ** more                 # how many syllables, and their middles
    return p * (1 / 8 if end else 3 / 8)

def best_loss(names):
    """The mean loss per symbol of the program itself. A name has one symbol more than letters: the end dot."""
    return sum(-math.log(name_chance(n)) for n in names) / sum(len(n) + 1 for n in names)

print(f"vime {name_chance('vime'):.6f}")
print(f"best possible: held out {best_loss(HELD):.3f}, training names {best_loss(TRAIN):.3f}")
</script>
<script type="text/x-python" data-part="check">
assert abs(name_chance("vime") - 0.000159375) < 1e-9, f"The chance of vime is 0.000159. Yours: {name_chance('vime'):.6f}. It has two vowels, each with 1/2."
assert abs(name_chance("alomu") - 0.5 * 0.15 / 27 * 0.4 / 100 * 3 / 8) < 1e-12, "alomu has three dark vowels, so the factor is (1/3) three times: vowel ** (1 + more)."
_b = best_loss(["vime"])
assert _b > 0, "The loss must be positive: -log."
assert abs(_b - 1.74885) < 1e-4, f"For vime alone the loss per symbol is 8.744 / 5 = 1.749. Yours: {_b:.3f}. Add up -log(chance) over the names. The division by symbols is already there."
</script>
<div data-hint>Independent choices multiply. <code>more</code> vowels come after the first one.</div>
<div data-hint><code>vowel ** (1 + more)</code> and <code>sum(-math.log(name_chance(n)) for n in names)</code></div>
</py-cell>

**1.580** on the held-out names. Our stored model has 1.642. From 2.997 it has walked 96% of the way that exists. The rest of the curve is flat because the floor is near, not because training is stuck. Without the floor you could not tell the two apart.

And look at the training names. The floor there is 1.569, and the stored model has 1.565 on all 800 of them. It is *better than the program that wrote them*. That is only possible in one way: it has learned some of these particular names by heart. A little memorising sits even in this good-looking run.

### The blame of a share

Here is the one new piece of the way back. A word collected `Σ share × value`. How does the loss change when one *score* grows?

- Let `worth` of word j be what one more share of j would do to the loss: the blame of the output, dotted with the value of j.
- Shares always add up to 1. So more for j means less for the others. What counts is how much j's worth differs from the *average* worth.
- A score with a small share has little effect: multiply by the share.

Together: `share × (worth − average worth)`, and divided by the √d that scaled the scores.

<py-cell id="d2-shares" title="Exercise · back through softmax" uses="attention">
<script type="text/x-python" data-part="starter">
def score_blame(shares, worth, root):
    """The blame of each score, before it was divided by root."""
    average = ____
    return [____ for s, w in zip(shares, worth)]

def by_nudging(scores, worth, root, e=1e-5):
    loss = lambda values: sum(s * w for s, w in zip(softmax([v / root for v in values]), worth))
    moved = lambda i, by: [v + by * (k == i) for k, v in enumerate(scores)]
    return [(loss(moved(i, e)) - loss(moved(i, -e))) / (2 * e) for i in range(len(scores))]

scores, worth, root = [2.0, 0.0, -2.0], [2.0, -1.0, 0.5], 2
shares = softmax([v / root for v in scores])
print("shares ", [round(s, 3) for s in shares])
print("formula", [round(v, 3) for v in score_blame(shares, worth, root)])
print("nudged ", [round(v, 3) for v in by_nudging(scores, worth, root)])
</script>
<script type="text/x-python" data-part="solution">
def score_blame(shares, worth, root):
    """The blame of each score, before it was divided by root."""
    average = sum(s * w for s, w in zip(shares, worth))
    return [s * (w - average) / root for s, w in zip(shares, worth)]

def by_nudging(scores, worth, root, e=1e-5):
    loss = lambda values: sum(s * w for s, w in zip(softmax([v / root for v in values]), worth))
    moved = lambda i, by: [v + by * (k == i) for k, v in enumerate(scores)]
    return [(loss(moved(i, e)) - loss(moved(i, -e))) / (2 * e) for i in range(len(scores))]

scores, worth, root = [2.0, 0.0, -2.0], [2.0, -1.0, 0.5], 2
shares = softmax([v / root for v in scores])
print("shares ", [round(s, 3) for s in shares])
print("formula", [round(v, 3) for v in score_blame(shares, worth, root)])
print("nudged ", [round(v, 3) for v in by_nudging(scores, worth, root)])
</script>
<script type="text/x-python" data-part="check">
_sc, _w, _r = [1.0, 3.0, 0.5, -1.0], [0.3, -2.0, 1.5, 4.0], 1.7
_sh = softmax([v / _r for v in _sc])
_a, _b = score_blame(_sh, _w, _r), by_nudging(_sc, _w, _r)
_near = lambda p, q: max(abs(x - y) for x, y in zip(p, q)) < 1e-6
assert abs(sum(_a)) < 1e-9, f"The blames of all scores must add up to 0, because raising every score by the same amount changes nothing. Yours add up to {sum(_a):.3f}. The average must be weighted with the shares."
assert not _near([v / _r for v in _a], _b), "Too large by the factor root: the scores were divided by it, so the blame is too."
assert _near(_a, _b), f"Nudging gives {[round(v, 3) for v in _b]}, you say {[round(v, 3) for v in _a]}. Share times (worth minus average), divided by root."
</script>
<div data-hint>The average worth, weighted with the shares: <code>sum(s * w …)</code>.</div>
<div data-hint><code>s * (w - average) / root</code></div>
</py-cell>

If one share is 1 and the others 0, all blames are 0: nothing is learned any more. This is the reason for the division by √d in [the scaling lesson](#/l/3-transformer/scaling-and-the-causal-mask), seen from the other side.

From here the blame of the scores goes to the queries and the keys, as through any dot product: the blame of a query is the sum of score blames times the keys, and the other way round.

### Why four names and not one, or all?

One name gives a noisy slope: the model leans towards `vime`, then towards the next one. All 800 give an exact slope, but a step then costs 200 times as much as with 4. A small batch is the compromise. On a GPU a larger batch costs hardly more time, because the machine works in parallel, so real runs use far larger ones: Karpathy's post speaks of "millions of tokens per step".

The white line on the board jitters for the same reason. Each point is the mean of 50 steps, or you would see mostly noise. The yellow line is smooth because it always uses the same 200 names.

### What the training cost

2,000 steps × 4 names × about 7 symbols = 57,000 exercises. Forward and backward together cost roughly three times the forward pass. In plain Python this took us about a minute, and in JavaScript (Node.js) 2 to 4 seconds. The arithmetic is the same: over the first 300 steps the two losses differed by less than 10⁻¹². Only the speed of the language differs. A GPU adds many thousands of multiplications at the same moment. "Everything else is just efficiency" is a true sentence, and efficiency is most of the job.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Loss stays at log(vocab) | The step is never applied, or the rate is 0 | Compare one number before and after a step |
| Loss far too good at once | No shift, or no mask | Print one exercise. Run the [prefix test](#/l/3-transformer/assembling-a-gpt~a-test-that-needs-no-trained-model) |
| Loss falls, then jumps up and stays | Rate too high | A tenth of the rate, or [clip the slopes](#/l/1-neural-networks/gradient-clipping) |
| Learns, but worse than a simpler model | A mistake in a backward pass | Gradient check, one number per table |
| Cannot learn four examples | Any of the above | Start here, not with the big run |
| After a restart the loss jumps | Adam's memory was not saved | Save it with the weights |
| Good loss, strange names | The start dot is missing when generating | Compare with what `example` feeds in |

### Harder exercises

1. In Step 3, use a batch of 1 and of 16 with the same 160 names. Which run ends lower? Count the steps before you explain it.
2. Train with `new_gpt(layers=1)`. Is the second block worth its 1,728 numbers after 40 steps?
3. Leave out the [bias correction](#/l/5-training/adamw~3-correct-the-empty-start) of Adam. What do the first ten losses look like?
4. Shuffle the letters inside every training name. Which numbers of the table in Step 4 can the model still beat?

### Interview questions

**How is a language model trained?** On its own text. Every place predicts the next token, the loss is the mean of −log of the share of the right one, backpropagation gives the slopes, and an optimiser such as AdamW moves the weights.

**Why is one forward pass enough for all places?** The causal mask hides the future from each place. So all predictions of a text can be computed together without any of them seeing its answer.

**Your loss is 0.02 after ten minutes. Are you happy?** No. Look for a leak: targets that are not shifted, a missing mask, or test text inside the training text.

**Training loss falls, held-out loss rises. What now?** The model is learning its data by heart. Stop at the best held-out loss, get more data, or make the model smaller or more [regularised](#/l/1-neural-networks/regularisation-and-dropout).

**What do you check before an expensive run?** First loss near log(vocab), a gradient check for own code, a few examples learned by heart, and a baseline to beat.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What are the exercises and the answers when a GPT is trained on `vime`?

<div slot="answer">

It reads `.vime` and should say `vime.`: the same text, one symbol later. Five exercises in one pass.

</div>
</recall-q>
<recall-q id="r2">

The four parts of a training step?

<div slot="answer">

Forward on a few texts, the mean loss, the slopes by going backward, one step of the optimiser.

</div>
</recall-q>
<recall-q id="r3">

Name the two cheap checks before a long run.

<div slot="answer">

The first loss is near log(vocab). And the model can learn four examples by heart.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-microgpt-post,karpathy-microgpt,karpathy-training-recipe,karpathy-nanogpt-train"></res-list>
