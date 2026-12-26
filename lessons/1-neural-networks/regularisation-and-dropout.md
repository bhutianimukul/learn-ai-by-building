---
id: 1-neural-networks/regularisation-and-dropout
title: Dropout and weight decay
build: Weight decay and dropout from scratch, one line each, fitted to a network that memorises its data. You measure what each does to the gap between training and validation loss.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["neuron", "slope-by-nudging"]
widget: regularisation-and-dropout
sources:
  - Srivastava et al., Dropout, A Simple Way to Prevent Neural Networks from Overfitting | https://jmlr.org/papers/volume15/srivastava14a/srivastava14a.pdf | 2014
  - Loshchilov and Hutter, Decoupled Weight Decay Regularization | https://arxiv.org/abs/1711.05101 | 2017
  - Goodfellow, Bengio and Courville, Deep Learning, chapter 7 | https://www.deeplearningbook.org/contents/regularization.html | 2016
  - Brown et al., Language Models are Few-Shot Learners (GPT-3) | https://arxiv.org/abs/2005.14165 | 2020
  - Chowdhery et al., PaLM | https://arxiv.org/abs/2204.02311 | 2022
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017
  - Karpathy, nanoGPT, train.py and model.py | https://github.com/karpathy/nanoGPT | opened 2026-12-26
  - PyTorch 2.16 documentation, Dropout | https://docs.pytorch.org/docs/2.16/generated/torch.nn.Dropout.html | opened 2026-12-26
  - PyTorch 2.16 documentation, AdamW | https://docs.pytorch.org/docs/2.16/generated/torch.optim.AdamW.html | opened 2026-12-26
  - Hugging Face, SmolLM2-135M, config.json | https://huggingface.co/HuggingFaceTB/SmolLM2-135M/blob/main/config.json | opened 2026-12-26
---

A service that leans on one lucky cache entry works until that entry is gone. So some teams switch off machines on purpose, to force a design that survives. You can do the same to a network while it trains. You can also charge it rent for every large weight. Both make it harder to memorise.

### What runs on this page

- **The data is made up.** It is the build log from [Overfitting and splits](#/l/1-neural-networks/overfitting-and-splits): 300 builds with 12 numbers each, called signals. A build fails when its first two signals add up to more than 0. The other ten mean nothing, and 20% of the labels are flipped.
- **The network is real.** 16 hidden neurons in plain Python, trained on this page. The numbers in the text were printed by this code. No language model runs.

## Predict

A layer hands four values to the next one: `1, 3, 2, 2`. They add up to 8. During training, each value is replaced by 0 with a chance of one half.

<predict-q id="p-scale" kind="number" answer="2">

On average only half of the sum is left. By what number must you multiply the survivors, so that the sum is 8 again on average?

<div slot="reveal">

**2**, which is `1 / (1 − 0.5)`. One draw may leave `0, 0, 2, 2`, doubled to 8. Another leaves `0, 3, 2, 0`, doubled to 10. Over 10,000 draws our code averaged 7.98.

That is all of dropout: some zeros, and one multiplication so that the next layer still gets what it expects.

</div>
</predict-q>

## Play

The box trains the network for 100 epochs (100 passes over 100 training builds) each time you change something. The solid line is the loss on 100 builds it never trains on. The thin dotted line stays: it is that same loss with both brakes off. Try these:

1. Both off. Where does the solid line turn?
2. Set **Weight decay** to 0.03. What happened to the turn, and to the training line?
3. Weight decay back to 0, **Dropout** to 0.5.
4. Weight decay to 0.3. The gap is almost gone. Is that good?

<brake-bench id="brakes"></brake-bench>

The player takes one training build through your network with dropout, and then shows the decay of one weight.

<flow-player flow="thin-and-shrink" input-from="#brakes" title="One build through a thinned network"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Two curves over time. Training loss keeps falling. Validation loss falls, turns and climbs. The distance between them is the gap. The brakes hold the two curves together.">
  <path class="ink" d="M26 16 L26 170 L280 170"/>
  <path class="ink" d="M30 50 Q90 110 150 130 Q210 150 274 158"/>
  <path class="ink hl" d="M30 48 Q70 96 104 98 Q170 92 274 34"/>
  <text x="168" y="40" font-size="17">validation</text>
  <text x="112" y="158" font-size="17">training</text>
  <path class="ink" d="M258 52 L258 146 M252 60 L258 50 L264 60 M252 138 L258 148 L264 138"/>
  <text x="208" y="104" font-size="18">gap</text>
  <text x="26" y="202" font-size="18">a brake keeps the</text>
  <text x="26" y="226" font-size="18">two lines together</text>
</svg>
</figure>

[[Overfitting]] is a gap: the training loss is low and the validation loss, on rows it never trains on, is high. Without a brake, our network ends with a training loss of 0.10 and a validation loss of 1.09. It is right on all 100 training builds and on 61 of the 100 new ones.

[Early stopping](#/l/1-neural-networks/overfitting-and-splits) ends training before that happens. The two methods here let training go on, and change *what* it can learn. Any change that is meant to lower the error on new data, and not the error on the training data, is called [[regularisation]].

### Brake 1: weight decay

To fit one odd row, a network needs a sharp bend at that row, and sharp bends need large weights. So pull every weight a little towards 0, at every step:

```python
w = w - rate * (slope + decay * w)
```

Without `decay * w` this is the update from [gradient descent](#/l/1-neural-networks/gradient-descent). `rate` is the learning rate. `decay` is a small number that you choose.

Think of the pull as rent. A weight that lowers the loss for many rows gets a steady push from its slope, and can pay. A weight that helped with a single row cannot, and fades.

<predict-q id="i-rent" kind="number" answer="1.988" tolerance="0.0005">

A weight is 2, its slope is 0, the rate is 0.2 and the decay is 0.03. What is it after one step?

<div slot="reveal">

`2 − 0.2 × 0.03 × 2 =` **1.988**. It lost 0.6%. That sounds like nothing, but our training takes 500 steps, and 0.994 to the power 500 is 0.049. A weight that nothing pushes keeps only 5% of its size.

</div>
</predict-q>

This is [[weight decay|weight-decay]]. The biases are left out: a bias shifts a threshold and does not make a bend sharper.

### Brake 2: dropout

[[Dropout]] switches off hidden neurons at random, during training only. For every row it rolls the dice again, so every row trains a different, thinner network. A switched-off neuron sends 0, so it has no part in that row's score, and the slope of its output weight from that row is 0. A neuron cannot rely on one particular neighbour, since that neighbour is often missing. The 2014 paper says that this "prevents units from co-adapting too much". Units are neurons, and co-adapting is learning to be useful only together.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="In training, two of four values are crossed out and the other two are doubled. When the network is used, all four values stay as they are.">
  <text x="14" y="30" font-size="19">training: roll the dice</text>
  <text x="26" y="72" font-size="22">1</text><path class="ink no" d="M18 76 L42 54"/>
  <text x="76" y="72" font-size="22">3</text><path class="ink no" d="M68 76 L92 54"/>
  <text x="122" y="72" font-size="22">2×2</text>
  <text x="182" y="72" font-size="22">2×2</text>
  <path class="ink hl" d="M118 82 Q170 88 226 81"/>
  <text x="14" y="126" font-size="19">in use: everybody works</text>
  <text x="26" y="164" font-size="22">1</text><text x="76" y="164" font-size="22">3</text><text x="134" y="164" font-size="22">2</text><text x="194" y="164" font-size="22">2</text>
  <text x="250" y="72" font-size="17" class="soft">the next row gets</text>
  <text x="250" y="94" font-size="17" class="soft">a new roll</text>
  <text x="250" y="164" font-size="17" class="soft">no dice, no scaling</text>
</svg>
</figure>

When you use or measure the network, dropout is off and all neurons work. The multiplication from Predict makes that switch safe: the next layer sees the same sum on average in both modes.

## Code along

Already loaded: `TRAIN`, `VAL` and `TEST`, 100 builds each; `loss(net, rows)`; `accuracy(net, rows)`; and `dice(seed)`, which returns a function `roll`. Each `roll()` gives a number between 0 and 1.

### Step 1: a weight that pays rent

<py-cell id="s1-decay" title="Step 1 · weight decay" uses="two_brakes">
<script type="text/x-python" data-part="starter">
def update(w, slope, rate, decay):
    return w - rate * (slope + ____)      # the pull grows with the weight

print("one step      ", round(update(2.0, 0.0, 0.2, 0.03), 4))

idle, useful = 2.0, 2.0
for _ in range(500):
    idle = update(idle, 0.0, 0.2, 0.03)            # nothing in the data needs it
    useful = update(useful, useful - 2, 0.2, 0.03)    # the data wants it to be 2
print("idle weight   ", round(idle, 3))
print("useful weight ", round(useful, 3))
</script>
<script type="text/x-python" data-part="solution">
def update(w, slope, rate, decay):
    return w - rate * (slope + decay * w)      # the pull grows with the weight

print("one step      ", round(update(2.0, 0.0, 0.2, 0.03), 4))

idle, useful = 2.0, 2.0
for _ in range(500):
    idle = update(idle, 0.0, 0.2, 0.03)            # nothing in the data needs it
    useful = update(useful, useful - 2, 0.2, 0.03)    # the data wants it to be 2
print("idle weight   ", round(idle, 3))
print("useful weight ", round(useful, 3))
</script>
<script type="text/x-python" data-part="check">
_a, _b = update(2.0, 0.0, 0.2, 0.03), update(-2.0, 0.0, 0.2, 0.03)
assert abs(_b) < 2, f"A weight of -2 became {_b}. The pull must go towards 0 from both sides. Multiply decay by w itself, so that the sign comes along."
assert abs(_a - 1.994) > 1e-9, "That pull is the same for every weight. It should grow with the weight: decay * w."
assert abs(_a - 1.988) < 1e-9, f"With slope 0, rate 0.2 and decay 0.03, a weight of 2 becomes 2 - 0.2 * 0.03 * 2 = 1.988. Yours is {_a}."
assert abs(update(1.0, 0.5, 0.2, 0.0) - 0.9) < 1e-9, "With decay 0 this must be the plain rule: w - rate * slope."
</script>
<div data-hint>A large weight pays more than a small one, and a negative weight must move up.</div>
<div data-hint><code>decay * w</code></div>
</py-cell>

The idle weight ends at 0.099. The useful one settles at 1.942. It gives up a little, because at that point the push from the data and the pull are equal.

### Step 2: dropout

<py-cell id="s2-dropout" title="Step 2 · dropout" uses="two_brakes">
<script type="text/x-python" data-part="starter">
def dropout(values, p, roll):
    out = []
    for v in values:
        if roll() < p:                 # happens with probability p
            out.append(____)
        else:
            out.append(____)           # make up for the missing ones
    return out

roll = dice(1)
layer = [1.0, 3.0, 2.0, 2.0]
for _ in range(4):
    print(dropout(layer, 0.5, roll))
sums = [sum(dropout(layer, 0.5, roll)) for _ in range(10_000)]
print("average sum", round(sum(sums) / len(sums), 2), " without dropout", sum(layer))
</script>
<script type="text/x-python" data-part="solution">
def dropout(values, p, roll):
    out = []
    for v in values:
        if roll() < p:                 # happens with probability p
            out.append(0.0)
        else:
            out.append(v / (1 - p))    # make up for the missing ones
    return out

roll = dice(1)
layer = [1.0, 3.0, 2.0, 2.0]
for _ in range(4):
    print(dropout(layer, 0.5, roll))
sums = [sum(dropout(layer, 0.5, roll)) for _ in range(10_000)]
print("average sum", round(sum(sums) / len(sums), 2), " without dropout", sum(layer))
</script>
<script type="text/x-python" data-part="check">
_r = dice(1)
_o = dropout([1.0] * 1000, 0.2, _r)
assert len(_o) == 1000, "Keep the length. A dropped value becomes 0 and stays in its place."
_z = _o.count(0.0)
assert _z, "Nothing was switched off. Append 0.0 when the roll is below p."
_k = max(_o)
assert abs(_k - 1.0) > 1e-9, "The survivors were not scaled up, so the next layer gets less than it expects. Divide them by the chance of staying, 1 - p."
assert abs(_k - 5.0) > 1e-9, "You divided by p. Here p is the chance of being dropped. Divide by the chance of staying, 1 - p. With p = 0.5 the two look the same."
assert abs(_k - 1.25) < 1e-9, f"With p = 0.2 a surviving 1.0 becomes 1 / 0.8 = 1.25. Yours is {_k}."
assert 150 < _z < 250, f"About 200 of 1,000 values should be 0 at p = 0.2. Yours: {_z}."
</script>
<div data-hint>A dropped value is replaced by 0. It is not removed.</div>
<div data-hint>With <code>p</code> as the chance to be dropped, <code>1 - p</code> stays. Divide by that: <code>v / (1 - p)</code>.</div>
</py-cell>

### Step 3: four networks, one table

`train(decay, p, update=…, dropout=…)` trains for 100 epochs with your two functions and returns the network. The four networks start from the same weights. This takes a few seconds.

<py-cell id="s3-table" title="Step 3 · what happens to the gap?" uses="two_brakes" needs="s1-decay,s2-dropout">
<script type="text/x-python" data-part="starter">
SETTINGS = {"plain": (0, 0), "weight decay": (0.03, 0), "dropout": (0, 0.5), "both": (0.03, 0.5)}
nets, table = {}, {}
print("               train    val    gap   right on val")
for name, (decay, p) in SETTINGS.items():
    net = train(decay, p, update=update, dropout=dropout)
    on_train = loss(net, TRAIN)
    on_val = ____                      # builds it has not trained on
    gap = ____
    nets[name], table[name] = net, (on_train, on_val, gap)
    print(f"{name:13} {on_train:6.3f} {on_val:6.3f} {gap:6.3f}   {accuracy(net, VAL):.0%}")
</script>
<script type="text/x-python" data-part="solution">
SETTINGS = {"plain": (0, 0), "weight decay": (0.03, 0), "dropout": (0, 0.5), "both": (0.03, 0.5)}
nets, table = {}, {}
print("               train    val    gap   right on val")
for name, (decay, p) in SETTINGS.items():
    net = train(decay, p, update=update, dropout=dropout)
    on_train = loss(net, TRAIN)
    on_val = loss(net, VAL)            # builds it has not trained on
    gap = on_val - on_train
    nets[name], table[name] = net, (on_train, on_val, gap)
    print(f"{name:13} {on_train:6.3f} {on_val:6.3f} {gap:6.3f}   {accuracy(net, VAL):.0%}")
</script>
<script type="text/x-python" data-part="check">
_t = table["plain"]
assert abs(_t[1] - loss(nets["plain"], TEST)) > 1e-9, "You opened the test pile. Compare settings on VAL and leave TEST closed."
assert abs(_t[1] - _t[0]) > 1e-9, "Both columns are the training loss. The second one needs loss(net, VAL)."
assert abs(_t[1] - 1.086) < 0.01, f"The plain network's validation loss should be about 1.086. Yours is {_t[1]:.3f}."
assert _t[2] > 0, "The gap is validation loss minus training loss. For the plain network it is positive."
assert abs(_t[2] - 0.990) < 0.01, f"The gap of the plain network should be about 0.99. Yours is {_t[2]:.3f}."
</script>
<div data-hint>The rows that training never touches are in <code>VAL</code>.</div>
<div data-hint><code>loss(net, VAL)</code> and <code>on_val - on_train</code></div>
</py-cell>

| | training loss | validation loss | gap | right on validation |
|---|---|---|---|---|
| plain | 0.096 | 1.086 | 0.990 | 61% |
| weight decay 0.03 | 0.423 | 0.633 | 0.210 | 66% |
| dropout 0.5 | 0.328 | 0.733 | 0.406 | 64% |
| both | 0.449 | 0.630 | 0.181 | 63% |

Read two columns at once. Every brake made the network *worse* on its training builds and better on new ones. That is the trade. The last column moves by a few builds out of 100, which could be luck. The loss moves far more, because the plain network is not only wrong on new builds but very sure.

One log could be luck as well. We trained on 20 different logs: each of the three settings ended with a lower validation loss than the plain network in all 20.

### Step 4: which weights could not pay?

We made this data, so we know that signals 1 and 2 carry the rule and the other ten carry nothing. Compare the typical size of the weights on each group.

<py-cell id="s4-inside" title="Step 4 · look at the weights" uses="two_brakes" needs="s1-decay,s2-dropout,s3-table">
<script type="text/x-python" data-part="starter">
def typical(net, first, last):
    """The average size, without the sign, of the weights on signals first..last-1."""
    sizes = [____ for weights in net["W"] for w in weights[first:last]]
    return sum(sizes) / len(sizes)

print("               real   noise")
for name, net in nets.items():
    print(f"{name:13} {typical(net, 0, 2):.3f}   {typical(net, 2, 12):.3f}")
</script>
<script type="text/x-python" data-part="solution">
def typical(net, first, last):
    """The average size, without the sign, of the weights on signals first..last-1."""
    sizes = [abs(w) for weights in net["W"] for w in weights[first:last]]
    return sum(sizes) / len(sizes)

print("               real   noise")
for name, net in nets.items():
    print(f"{name:13} {typical(net, 0, 2):.3f}   {typical(net, 2, 12):.3f}")
</script>
<script type="text/x-python" data-part="check">
_v = typical({"W": [[-1.0, 3.0, 0.0]]}, 0, 2)
assert _v != 1.0, "A weight of -1 and one of 3 average to 1 here, because the signs cancel. Take the size without the sign: abs(w)."
assert _v != 5.0, "That is the average square. Use abs(w)."
assert _v == 2.0, f"For the weights -1 and 3 the typical size is 2. Yours is {_v}."
</script>
<div data-hint>−0.5 and 0.5 are equally large. Which Python function drops the sign?</div>
</py-cell>

In the plain network the weights on the ten meaningless signals are about as large as those on the two real ones: 0.364 against 0.382. With weight decay they are 0.052 against 0.168. Nobody told the decay which signals are real. The real ones earn their rent on many builds, and the noise earns it on few.

## Break it

<break-it id="b1">

**Experiment 1: forget to switch dropout off.** Take the network trained with dropout and measure its validation loss five times, with dropout still on.

<predict-q id="b1-p" kind="choice">

Nothing about the network or the rows changes between the five. What do you see?

- The same number five times, a little above 0.733
- <span data-correct>Five different numbers</span>
- An error

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · dropout left on" uses="two_brakes" needs="s1-decay,s2-dropout">
<script type="text/x-python" data-part="starter">
net = train(0, 0.5, update=update, dropout=dropout)
roll = dice(1)
print("off:", [round(loss(net, VAL), 3) for _ in range(5)])
print("on: ", [round(loss(net, VAL, lambda h: dropout(h, 0.5, roll)), 3) for _ in range(5)])
</script>
</py-cell>

<div slot="why">

Off: 0.733 every time. On: **0.787, 0.705, 0.634, 0.778, 0.852**. Each measurement uses other thinned networks. One of the five is even far better than the truth, so a script that keeps "the best validation loss" would keep a lucky roll.

In PyTorch the switch is `model.eval()` before you measure and `model.train()` before you go on. Forget the first and your service gives different answers to the same request. Forget the second and dropout is silently off for the rest of training. Neither raises an error. A test that catches the first: send the same input twice and compare.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: more must be better.** Weight decay of 0.03 shrank the gap from 0.99 to 0.21. Turn it up ten times, to 0.3.

<predict-q id="b2-p" kind="choice">

What happens to the gap, and to the network?

- The gap grows again
- The gap shrinks and the network gets better on new builds
- <span data-correct>The gap shrinks and the network becomes useless</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · too much rent" uses="two_brakes" needs="s1-decay,s2-dropout">
<script type="text/x-python" data-part="starter">
for decay in (0.03, 0.1, 0.3):
    net = train(decay, 0, update=update, dropout=dropout)
    on_train, on_val = loss(net, TRAIN), loss(net, VAL)
    answers = [answer(net, hidden_values(net, x)) for x, _ in VAL]
    print(f"decay {decay:<4}  train {on_train:.3f}  val {on_val:.3f}  gap {on_val - on_train:.3f}  right {accuracy(net, VAL):.0%}"
          f"  answers from {min(answers):.2f} to {max(answers):.2f}")
</script>
</py-cell>

<div slot="why">

At 0.3 the gap is **0.023**, the smallest so far, and the network is right on 48% of new builds. Its answers all lie between 0.40 and 0.49: it says "probably passes" to everything. The training loss is 0.666, and always answering 50% costs 0.693. No signal can pay such a rent.

This is underfitting. A small gap is not the goal. A low validation loss is, and a small gap is only a sign that you are not memorising. So choose the strength on the validation rows, like any other setting. Here 0.1 had the lowest validation loss of the three, 0.607 against 0.633 for 0.03. On 100 rows that difference is too small to trust.

</div>
</break-it>

## In real models

Both brakes appear in the training code of language models, and they are not used equally.

| Run | What is published |
|---|---|
| Transformer, 2017, base model for translation | Dropout 0.1 |
| GPT-3, 2020, pretraining | Weight decay 0.1 |
| PaLM, 2022, pretraining | No dropout |
| PaLM, fine-tuning | Dropout 0.1 "in most cases" |
| nanoGPT, defaults | Weight decay 0.1, dropout 0.0 |

<claim-tag kind="documented"></claim-tag> From the papers and the public code. Each row holds only what we looked up. The GPT-3 paper says its decay is there "to provide a small amount of regularization". nanoGPT's comment next to its dropout setting reads: "for pretraining 0 is good, for finetuning try 0.1+". The published settings of SmolLM2-135M have an attention dropout of 0.0.

**Why so little dropout in pretraining?** <claim-tag kind="inferred"></claim-tag> Dropout fights memorising, and memorising needs repetition. Our network reads the same 100 builds 100 times. A pretraining run reads far more text than it could repeat often, so there is less to fight, and dropout has a price: the 2014 paper says that a dropout network "typically takes 2-3 times longer to train". Fine-tuning has a small dataset and several passes. That is our situation again, and there the setting comes back.

**What to do with this as an engineer**

1. Fine-tuning on a few thousand rows: watch both losses. If the gap opens, use early stopping first, since it costs nothing. Then try dropout around 0.1 or more weight decay.
2. Before you add a brake, check that you have a gap. If the training loss is poor as well, a brake makes things worse.
3. Put the same-input-twice test in your build. It catches a model that was served in training mode.

## Go deeper

### What the brakes did not do

Early stopping on the plain network would have kept epoch 5, with a validation loss of 0.621. Weight decay ended at 0.633 and both brakes at 0.630. So on this small problem the brakes did not find a better network than stopping in time. Differences this small are too small to trust on 100 rows.

They changed something else: *when* you stop stopped mattering so much. The plain network's validation loss climbs from 0.621 to 1.086 if you wait. With weight decay it goes from 0.615 to 0.633. Averaged over 20 logs, the lowest point of the run was 0.616 plain, 0.610 with weight decay and 0.606 with both. Those are small gains.

The 2014 paper has larger networks and larger gains. On images of handwritten digits, a standard network is listed with 1.60% errors and one with dropout with 1.35%. In its comparison of methods on the same task, weight decay alone gave 1.62%, dropout with weight decay 1.25%, and dropout with a cap on the size of each neuron's weights (max-norm) 1.05%.

### Two ways to write weight decay

You can also put the rent into the loss: add `decay / 2 * w * w` for every weight. The slope of that term is `decay * w`. (Nudge `w * w` and it moves twice `w` times as fast. The half cancels the two.) So the plain rule, applied to the new loss, gives:

$$w \leftarrow w - \eta\,(g + \lambda w) = (1 - \eta\lambda)\,w - \eta\,g$$

Here $\eta$ is the rate, $g$ the slope and $\lambda$ ("lambda") the decay. This is your `update`. The first way is called L2 regularisation and the second weight decay, and with plain gradient descent they are the same.

With Adam they are not. Adam, the usual kind of optimiser for language models, divides each weight's slope by that weight's own usual slope size, so that all weights move at a similar speed. If the rent is part of the slope, the rent is divided too.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Rent inside the division: slope plus rent, divided by the usual size. Crossed out. Rent outside the division: slope divided by the usual size, then plus rent. That is AdamW.">
  <text x="14" y="40" font-size="21">(slope + rent) ÷ usual size</text>
  <path class="ink no" d="M8 36 L262 28"/>
  <text x="282" y="40" font-size="16" class="soft">steep weights pay</text>
  <text x="282" y="60" font-size="16" class="soft">almost nothing</text>
  <text x="14" y="104" font-size="21">slope ÷ usual size  + rent</text>
  <path class="ink hl" d="M12 114 Q130 121 256 113"/>
  <text x="282" y="104" font-size="16" class="soft">AdamW: the same</text>
  <text x="282" y="124" font-size="16" class="soft">rate for all</text>
</svg>
</figure>

### Exercise: charge the rent outside

A simplified Adam: we give it the usual slope size as a fixed number. The real one keeps a running estimate. Two weights start at 1, and their slopes are 0 on average, so only the rent moves them.

<py-cell id="d1-adamw" title="Harder 1 · inside or outside the division" uses="two_brakes">
<script type="text/x-python" data-part="starter">
def rent_inside(w, slope, usual, rate, decay):
    return w - rate * (slope + decay * w) / usual

def rent_outside(w, slope, usual, rate, decay):
    return ____                        # divide the slope, and only the slope

for usual in (10, 0.1):
    a = b = 1.0
    for _ in range(1000):
        a = rent_inside(a, 0.0, usual, 0.001, 0.1)
        b = rent_outside(b, 0.0, usual, 0.001, 0.1)
    print(f"usual slope {usual:<4}  inside {a:.3f}   outside {b:.3f}")
</script>
<script type="text/x-python" data-part="solution">
def rent_inside(w, slope, usual, rate, decay):
    return w - rate * (slope + decay * w) / usual

def rent_outside(w, slope, usual, rate, decay):
    return w - rate * slope / usual - rate * decay * w      # divide the slope, and only the slope

for usual in (10, 0.1):
    a = b = 1.0
    for _ in range(1000):
        a = rent_inside(a, 0.0, usual, 0.001, 0.1)
        b = rent_outside(b, 0.0, usual, 0.001, 0.1)
    print(f"usual slope {usual:<4}  inside {a:.3f}   outside {b:.3f}")
</script>
<script type="text/x-python" data-part="check">
assert abs(rent_outside(1.0, 0.0, 10, 0.1, 0.5) - rent_outside(1.0, 0.0, 0.1, 0.1, 0.5)) < 1e-12, "With slope 0, the usual slope size must not matter. Take the rent out of the division."
_x = rent_outside(1.0, 0.0, 10, 0.1, 0.5)
assert abs(_x - 0.5) > 1e-9, "The rent is still multiplied by the rate: rate * decay * w."
assert abs(_x - 0.95) < 1e-9, f"With slope 0, rate 0.1 and decay 0.5, a weight of 1 becomes 0.95. Yours is {_x}."
assert abs(rent_outside(1.0, 4.0, 2.0, 0.1, 0.0) - 0.8) < 1e-9, "With decay 0, the step is rate * slope / usual. For slope 4 and usual size 2 at rate 0.1 the weight goes from 1 to 0.8."
</script>
<div data-hint>There are two separate subtractions from <code>w</code>.</div>
<div data-hint><code>w - rate * slope / usual - rate * decay * w</code></div>
</py-cell>

Inside, the weight with steep slopes keeps 0.990 of its size and the other 0.368: the first hardly pays. Outside, both keep 0.905. Loshchilov and Hutter showed this problem in 2017 and named the fix *decoupled* weight decay. Adam with this fix is **AdamW**, which nanoGPT uses, and which you build in [AdamW](#/l/5-training/adamw).

### What dropout averages

With 16 hidden neurons there are 2^16 = 65,536 possible thinned networks, and all share the same weights. The paper's view: dropout trains this crowd, and the full network with no dice is a cheap stand-in for the average of all their answers. You can test that on one build.

<py-cell id="d2-crowd" title="Harder 2 · one network or the average of 2,000" uses="two_brakes" needs="s1-decay,s2-dropout">
<script type="text/x-python" data-part="starter">
net = train(0, 0.5, update=update, dropout=dropout)

def crowd(net, x, runs=2000):
    """The answers of many thinned networks for one build."""
    h, roll = hidden_values(net, x), dice(3)
    return [answer(net, ____) for _ in range(runs)]

for x, label in VAL[:4]:
    answers = crowd(net, x)
    print(f"full network {answer(net, hidden_values(net, x)):.3f}   average of the crowd {____:.3f}   from {min(answers):.3f} to {max(answers):.3f}")
</script>
<script type="text/x-python" data-part="solution">
net = train(0, 0.5, update=update, dropout=dropout)

def crowd(net, x, runs=2000):
    """The answers of many thinned networks for one build."""
    h, roll = hidden_values(net, x), dice(3)
    return [answer(net, dropout(h, 0.5, roll)) for _ in range(runs)]

for x, label in VAL[:4]:
    answers = crowd(net, x)
    print(f"full network {answer(net, hidden_values(net, x)):.3f}   average of the crowd {sum(answers) / len(answers):.3f}   from {min(answers):.3f} to {max(answers):.3f}")
</script>
<script type="text/x-python" data-part="check">
_c = crowd(net, VAL[0][0], 500)
assert len(_c) == 500, "crowd should return one answer per run."
assert len(set(_c)) > 50, "All answers are the same, so nothing was switched off. Pass dropout(h, 0.5, roll) to answer, with a new roll for every run."
_m = sum(_c) / len(_c)
assert 0.24 < _m < 0.33, f"The average for the first build should be about 0.28. Yours is {_m:.3f}. Did you scale the survivors?"
assert abs(sum(answers) / len(answers) - 0.768) < 0.02, "The fourth build's average should be about 0.77."
</script>
<div data-hint>Thin the hidden values, and give the result to <code>answer</code>.</div>
<div data-hint><code>dropout(h, 0.5, roll)</code>, and <code>sum(answers) / len(answers)</code>.</div>
</py-cell>

For the first build the full network says 0.246 and the crowd averages 0.283. For the others: 0.962 and 0.943, 0.884 and 0.856, 0.795 and 0.768. Close, not equal. Over all 100 validation builds the two differ by 0.024 on average (500 runs each).

Look at the spread too. For the first build single members say anything from 0.013 to 0.872.

### Which numbers get decayed

nanoGPT's rule fits in one line. Any tensor (a block of numbers) with two or more dimensions is decayed, and the rest is not. Its comment: "all weight tensors in matmuls + embeddings decay, all biases and layernorms don't". *Matmuls* are matrix multiplications, and *layernorms* are layers that rescale values. You did the same: `train` passes a decay of 0 for every bias. The Deep Learning textbook gives a reason. A bias controls one variable and not the meeting of two, so leaving it free adds little overfitting, while decaying it "can introduce a significant amount of underfitting".

How strong is a decay of 0.1? Multiply by the rate. nanoGPT's highest rate is 0.0006, so an idle weight loses 0.00006 of itself per step and needs about 11,550 steps to halve. The run has 600,000 steps. Our decay of 0.03 at a rate of 0.2 halves an idle weight in about 115 steps. So the bare decay number says little without the rate and the number of steps. Check yours: PyTorch's `AdamW` uses a decay of 0.01 if you say nothing.

### Traps in the names

- **p means two things.** In the 2014 paper, `p` is the chance that a neuron is *kept*. In PyTorch's `nn.Dropout(p)` it is the chance of being *zeroed*. A paper's 0.8 is PyTorch's 0.2.
- **Where the scaling happens.** The paper scales the weights down when the network is used. PyTorch, and you, scale the survivors up during training, so that nothing changes at serving time. The paper describes this second form too.
- **Training loss above validation loss.** With dropout on, the training loss your loop prints comes from thinned networks, and the validation loss from the full one. So the training number can be the higher one, with nothing wrong. To compare, measure both with dropout off, as in Step 3.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| The same request gives different answers | Dropout on while serving (or a sampling temperature above 0) | Send one input twice and compare the raw scores |
| Validation loss jumps between two measurements of one checkpoint | Measured in training mode | Measure twice without training in between |
| The network got worse on *all* rows after adding dropout | Survivors not scaled | Compare the average layer sum with and without dropout |
| Every answer drifts to the same value | Decay too strong for this rate | Print the typical weight size over time |
| Decay has almost no effect with Adam | Rent inside the division | Use AdamW |
| Overfitting starts right after the first validation run | `model.train()` missing after it | Print `model.training` in the loop |

We made the third bug on purpose. The same network trained with `v` in place of `v / (1 - p)` ends with a validation loss of 1.085, almost the plain 1.086, because in use its neurons send twice what the output learned to expect.

### Harder exercises

1. Drop *signals* instead of hidden neurons. Which should you drop less, and why? (The paper keeps inputs with a chance closer to 1.)
2. Decay the biases too and compare on `VAL`.
3. Train the plain network on 25, 50 and 100 rows, with and without weight decay. When does the brake help most?

### Interview questions

**Your fine-tuned model has a training loss of 0.2 and a validation loss of 1.1. What do you do?**
Rule out a leak or a mismatch between the piles. Then go back to the best validation checkpoint. Then, in this order: more or more varied data, fewer epochs, dropout or weight decay, a smaller part of the model to train. Choose on validation, report on test.

**What is dropout, and what changes at inference?**
In training, each activation is set to 0 with probability p and the survivors are divided by 1 − p. At inference it is off and nothing is scaled. It forces redundancy, and can be read as training many thinned networks that share weights.

**Is weight decay the same as L2 regularisation?**
With plain gradient descent, yes. With Adam, no: the L2 slope is divided by each weight's usual slope size, so weights with steep slopes are hardly decayed. AdamW applies the decay outside that division.

**Why is dropout often 0 in pretraining?**
The PaLM paper and nanoGPT's defaults document that it is. The usual reasoning is that little text repeats often enough to be the main danger, while dropout makes training slower. State it as reasoning.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Write the update of one weight with weight decay. What happens to a weight that the data does not need?

<div slot="answer">

`w = w - rate * (slope + decay * w)`. With a slope of 0 it is multiplied by `1 - rate * decay` at every step, so it fades towards 0. A useful weight is pushed back by its slope.

</div>
</recall-q>
<recall-q id="r2">

What does dropout do in training, what does it do in use, and why the factor 1 / (1 − p)?

<div slot="answer">

In training it sets each value to 0 with probability p, with a new roll for every row, and multiplies the survivors by 1 / (1 − p). In use it does nothing. The factor keeps the average sum the same, so the next layer sees the same size in both modes.

</div>
</recall-q>
<recall-q id="r3">

A brake made the gap between training and validation loss almost zero. Is the model good?

<div slot="answer">

Not necessarily. With a decay of 0.3 our gap was 0.023 and the network was right on 48% of new builds. Look at the validation loss itself. A small gap with two bad losses is underfitting.

</div>
</recall-q>
</recall-set>

Next: [learning-rate schedules](#/l/1-neural-networks/learning-rate-schedules), which change the size of the step during the run.

## Resources

<res-list ids="srivastava-dropout,loshchilov-adamw,goodfellow-dl-regularization,pytorch-dropout,karpathy-nanogpt-train"></res-list>
