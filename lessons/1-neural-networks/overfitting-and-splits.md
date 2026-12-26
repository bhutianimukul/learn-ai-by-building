---
id: 1-neural-networks/overfitting-and-splits
title: Overfitting, and train/validation/test splits
build: A network that memorises noise, the three-way split that exposes it, a training loop that keeps the best epoch, and a test pile that is opened once.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["neuron", "training-vs-inference"]
widget: overfitting-and-splits
sources:
  - Goodfellow, Bengio and Courville, Deep Learning, chapter 5 | https://www.deeplearningbook.org/contents/ml.html | 2016
  - Zhang et al., Understanding deep learning requires rethinking generalization | https://arxiv.org/abs/1611.03530 | 2016-11-10
  - Brown et al., Language Models are Few-Shot Learners (GPT-3) | https://arxiv.org/abs/2005.14165 | 2020-05-28
  - Ouyang et al., Training language models to follow instructions with human feedback (InstructGPT) | https://arxiv.org/abs/2203.02155 | 2022-03-04
  - Nakkiran et al., Deep Double Descent | https://arxiv.org/abs/1912.02292 | 2019-12-04
  - nanoGPT, train.py and the OpenWebText prepare.py | https://github.com/karpathy/nanoGPT/blob/3adf61e154c3fe3fca428ad6bc3818b27a3b8291/train.py | commit of 2025-11-12
  - scikit-learn, Cross-validation | https://scikit-learn.org/stable/modules/cross_validation.html | opened 2026-12-26
---

A function that returns the right answer for every test you wrote may still be wrong: it may have a lookup table of your tests inside. A network can do the same to its training data. In this lesson you make that happen on purpose, and then build the check that catches it.

### What runs on this page

- **The data is made up**, so that we know the truth about it. It is a log of 300 builds. Each build has 12 numbers about it, which we call signals. A build fails when its first two signals add up to more than 0. The other ten signals mean nothing. Then 20% of the labels were flipped, the way a flaky test flips a build.
- **The network is real.** It is a small [multi-layer perceptron](#/l/1-neural-networks/an-mlp) in plain Python, trained on this page. All results in the text were printed by this code. One optional NumPy cell was not run with the real NumPy, and says so.

## Predict

<predict-q id="p-gap" kind="choice">

A network with 16 hidden neurons trains on 100 of these builds until it is right on **all 100**. Remember that about 20 of the 100 labels are flipped at random. How often is it right on 100 builds it has never seen?

- About 100%
- About 80%, because 20% of the labels are random
- <span data-correct>Clearly below 80%</span>

<div slot="reveal">

**61%.** Nobody can beat about 80% on new builds, because the flips cannot be predicted. So a perfect training score is not good news. To get there, the network had to learn the flipped labels too, and what it learned about them is false for every other build.

</div>
</predict-q>

## Play

The box trains the network for 100 epochs each time you change something. An [[epoch]] is one full pass over the training rows. Both lines show the [[loss]]: how wrong the network is, lower is better. Try these:

1. Drag **Stop after epoch** to 0 and slowly back to 100. Which line turns, and where?
2. Set **Flipped labels** to 50%. Now every label is a coin flip and there is nothing to learn. Does the training line know that?
3. Set **Hidden neurons** to 1. What happens to the distance between the lines?

<overfit-lab id="lab"></overfit-lab>

<flow-player flow="stop-in-time" input-from="#lab" title="One training run, watched by two piles"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="Two curves over epochs. The training loss keeps falling. The validation loss falls, turns, and rises. Keep the network from the turn.">
  <path class="ink" d="M30 20 L30 180 L285 180"/>
  <path class="ink" d="M34 50 C80 110 160 150 280 168"/>
  <path class="ink hl" d="M34 44 C60 96 84 112 110 110 C170 104 220 70 280 34"/>
  <text x="196" y="158" font-size="16">training</text>
  <text x="170" y="56" font-size="16">validation</text>
  <path class="ink" d="M106 176 L106 122 M99 131 L106 120 L113 131"/>
  <text x="60" y="204" font-size="17">keep this one</text>
  <text x="226" y="204" font-size="15" class="soft">epochs</text>
</svg>
</figure>

<catch-up id="neuron">

In this lesson: 16 such neurons read the 12 signals, and one more reads those 16. Together they hold 225 numbers that training can change.

</catch-up>

The [[training loss|loss]] is measured on the same rows the network is learning from. It answers "how well do you know these rows?" We care about a different question: how well do you do on rows you have not seen? That is [[generalisation|generalization]].

**[[Overfitting]]** is the distance between those two answers getting large. The network fits the rows, and not the rule behind them. The opposite, **underfitting**, is a network that does badly even on its training rows.

You cannot see overfitting from inside training, because the training loss falls the whole time. You need rows that training never touched. Here is our run:

| Epoch | Training loss | Validation loss |
|---|---|---|
| 0 | 0.69 | 0.71 |
| 5 | 0.48 | **0.62** |
| 20 | 0.38 | 0.69 |
| 40 | 0.30 | 0.77 |
| 100 | 0.10 | 1.09 |

The loss here is [cross-entropy](#/l/1-neural-networks/entropy-and-cross-entropy): the average surprise at the right label. Always answering "50%" costs 0.69. So at epoch 100 the network does worse on new builds than something that knows nothing. It is not only wrong about them, it is wrong and sure.

<predict-q id="p-keep" kind="number" answer="5">

You can save a copy of the network after any epoch. From the table, which epoch's copy would you ship?

<div slot="reveal">

**5**, where the validation loss is lowest. Stopping there is called [[early stopping|early-stopping]].

</div>
</predict-q>

But now you have *used* the validation rows to make a choice, so they are no longer untouched. That is why there are three piles:

| Pile | Who learns from it | How often you look |
|---|---|---|
| **Training** | The network: its weights are fitted to it | Every step |
| **[[Validation|validation-set]]** | You: when to stop, how wide, which learning rate | Every epoch, every experiment |
| **[[Test|test-set]]** | Nobody | Once, at the end |

In software terms, training rows are the tests you develop against, validation is staging, and the test pile is production traffic you replay once. The comparison stops here: a staging bug shows itself, while an overfitted choice looks like a success.

## Code along

Loaded for you: `LOG`, the 300 rows as `(signals, label)`, and `shuffled(rows, seed)`. Also `new_net(hidden)`, `loss(net, rows)`, `accuracy(net, rows)` and `train_epoch(net, rows)`, which changes the network it is given.

### Step 1: three piles

The log was written with all passed builds first. Shuffle, then cut into thirds.

<py-cell id="s1-split" title="Step 1 · split" uses="split_lab">
<script type="text/x-python" data-part="starter">
def split(rows, seed=1):
    rows = ____                    # a new order that depends only on the seed
    third = len(rows) // 3
    return rows[:third], ____, rows[2 * third:3 * third]

train, val, test = split(LOG)
for name, pile in (("train", train), ("validation", val), ("test", test)):
    print(name, len(pile), "rows,", sum(label for _, label in pile), "failed")
</script>
<script type="text/x-python" data-part="solution">
def split(rows, seed=1):
    rows = shuffled(rows, seed)    # a new order that depends only on the seed
    third = len(rows) // 3
    return rows[:third], rows[third:2 * third], rows[2 * third:3 * third]

train, val, test = split(LOG)
for name, pile in (("train", train), ("validation", val), ("test", test)):
    print(name, len(pile), "rows,", sum(label for _, label in pile), "failed")
</script>
<script type="text/x-python" data-part="check">
_p = split(LOG)
_ids = [{id(row) for row in pile} for pile in _p]
assert [len(p) for p in _p] == [100, 100, 100], f"Each pile should hold 100 rows. Yours hold {[len(p) for p in _p]}. The middle pile is rows[third:2 * third]."
assert not (_ids[0] & _ids[1] or _ids[1] & _ids[2] or _ids[0] & _ids[2]), "Some rows are in two piles. A row the network trained on cannot also judge it. The middle pile starts where the first one ends: rows[third:2 * third]."
_f = [sum(label for _, label in p) for p in _p]
assert max(_f) < 90 and min(_f) > 10, f"Your piles hold {_f} failed builds. The log is sorted, so without a shuffle one pile holds hardly any failures. Use shuffled(rows, seed)."
assert _p[0] == split(LOG)[0], "Two calls with the same seed must give the same split, or last week's validation rows become this week's training rows."
</script>
<div data-hint>The first gap is <code>shuffled(rows, seed)</code>.</div>
<div data-hint>The second pile runs from <code>third</code> to <code>2 * third</code>.</div>
</py-cell>

You should see 44, 52 and 59 failed builds. Real projects usually give training more than a third. We keep the other two large so their scores are less noisy.

### Step 2: watch both losses

<py-cell id="s2-curves" title="Step 2 · two curves" uses="split_lab" needs="s1-split">
<script type="text/x-python" data-part="starter">
def curves(net, train, val, epochs=100):
    lines = [(0, loss(net, train), loss(net, val))]
    for epoch in range(1, epochs + 1):
        train_epoch(net, ____)                       # who may the network learn from?
        lines.append((epoch, loss(net, train), ____))
    return lines

net = new_net(16)
lines = curves(net, train, val)
for epoch, on_train, on_val in lines[::20]:
    print(f"epoch {epoch:3}  training {on_train:.2f}  validation {on_val:.2f}")
print("right on", accuracy(net, train), "of training and", accuracy(net, val), "of validation")
</script>
<script type="text/x-python" data-part="solution">
def curves(net, train, val, epochs=100):
    lines = [(0, loss(net, train), loss(net, val))]
    for epoch in range(1, epochs + 1):
        train_epoch(net, train)                      # who may the network learn from?
        lines.append((epoch, loss(net, train), loss(net, val)))
    return lines

net = new_net(16)
lines = curves(net, train, val)
for epoch, on_train, on_val in lines[::20]:
    print(f"epoch {epoch:3}  training {on_train:.2f}  validation {on_val:.2f}")
print("right on", accuracy(net, train), "of training and", accuracy(net, val), "of validation")
</script>
<script type="text/x-python" data-part="check">
_n = new_net(4)
_l = curves(_n, train, val, epochs=30)
_r = new_net(4)
for _ in range(30): train_epoch(_r, train)
assert len(_l) == 31, f"30 epochs plus the untrained start is 31 lines. You have {len(_l)}."
assert abs(_l[-1][1] - loss(_r, train)) < 1e-9, "The training loss is not what 30 epochs on the training rows give. Pass train to train_epoch, and nothing else: rows that teach the network cannot judge it."
assert abs(_l[-1][2] - loss(_r, val)) < 1e-9, "The third number of each line should be loss(net, val)."
</script>
<div data-hint>Only one pile may ever reach <code>train_epoch</code>.</div>
<div data-hint><code>train_epoch(net, train)</code>, then <code>loss(net, val)</code>. Measuring changes nothing in the network.</div>
</py-cell>

The network ends right on 100% of the training rows and 61% of the validation rows. We ran 20 other logs through the same code. In all 20 the validation loss ended at least 10% above its lowest point.

### Step 3: keep the best one

Train, and keep a copy whenever the validation loss reaches a new low. Give up after `patience` epochs without one.

<py-cell id="s3-best" title="Step 3 · early stopping" uses="split_lab" needs="s1-split">
<script type="text/x-python" data-part="starter">
import copy

def train_and_keep(net, train, val, epochs=60, patience=15):
    best, best_epoch, best_loss = copy.deepcopy(net), 0, loss(net, val)
    for epoch in range(1, epochs + 1):
        train_epoch(net, train)
        now = loss(net, val)
        if ____:                                    # a new low
            best, best_epoch, best_loss = ____, epoch, now
        elif epoch - best_epoch >= patience:
            break
    return best, best_epoch, best_loss

best, epoch, low = train_and_keep(new_net(16), train, val)
print("kept epoch", epoch, "with validation loss", round(low, 2))
print("right on", accuracy(best, train), "of training and", accuracy(best, val), "of validation")
</script>
<script type="text/x-python" data-part="solution">
import copy

def train_and_keep(net, train, val, epochs=60, patience=15):
    best, best_epoch, best_loss = copy.deepcopy(net), 0, loss(net, val)
    for epoch in range(1, epochs + 1):
        train_epoch(net, train)
        now = loss(net, val)
        if now < best_loss:                         # a new low
            best, best_epoch, best_loss = copy.deepcopy(net), epoch, now
        elif epoch - best_epoch >= patience:
            break
    return best, best_epoch, best_loss

best, epoch, low = train_and_keep(new_net(16), train, val)
print("kept epoch", epoch, "with validation loss", round(low, 2))
print("right on", accuracy(best, train), "of training and", accuracy(best, val), "of validation")
</script>
<script type="text/x-python" data-part="check">
_b, _e, _low = train_and_keep(new_net(16), train, val)
assert _e == 5, f"The lowest validation loss is at epoch 5. You kept epoch {_e}. A new low means now < best_loss."
assert abs(loss(_b, val) - _low) < 1e-9, f"You report a loss of {_low:.2f}, but the network you return has {loss(_b, val):.2f}. You kept a reference, and training went on changing that same network. Keep a copy: copy.deepcopy(net)."
</script>
<div data-hint>A new low is <code>now &lt; best_loss</code>.</div>
<div data-hint><code>train_epoch</code> changes <code>net</code> in place. <code>best = net</code> is a second name for the same dictionary. You need <code>copy.deepcopy(net)</code>.</div>
</py-cell>

The kept network is right on 81% of the training rows and 68% of the validation rows. It knows its training rows less well and new rows better.

### Step 4: choose, then open the test pile once

How many hidden neurons? You choose this before training, so it is a [[hyperparameter]]. The test pile here is sealed: it counts how often anyone reads it.

<py-cell id="s4-choose" title="Step 4 · one look at the test pile" uses="split_lab" needs="s1-split,s3-best">
<script type="text/x-python" data-part="setup">
class Sealed(list):
    """A list that counts how often somebody reads its rows."""
    opened = 0
    def __iter__(self):
        self.opened += 1
        return super().__iter__()
</script>
<script type="text/x-python" data-part="starter">
def choose(widths, train, val, test):
    tried = {hidden: train_and_keep(new_net(hidden), train, val) for hidden in widths}
    for hidden, (net, epoch, low) in tried.items():
        print(f"{hidden:3} hidden: {size_of(net):3} numbers, kept epoch {epoch:2}, validation {low:.3f}")
    winner = min(tried, key=lambda hidden: ____)     # tried[hidden] is (net, epoch, validation loss)
    return winner, ____                              # the winner's loss on the test pile

sealed = Sealed(test)
winner, final = choose((1, 2, 8, 32), train, val, sealed)
print("winner:", winner, "| test loss", round(final, 3), "| test pile opened", sealed.opened, "time(s)")
</script>
<script type="text/x-python" data-part="solution">
def choose(widths, train, val, test):
    tried = {hidden: train_and_keep(new_net(hidden), train, val) for hidden in widths}
    for hidden, (net, epoch, low) in tried.items():
        print(f"{hidden:3} hidden: {size_of(net):3} numbers, kept epoch {epoch:2}, validation {low:.3f}")
    winner = min(tried, key=lambda hidden: tried[hidden][2])     # tried[hidden] is (net, epoch, validation loss)
    return winner, loss(tried[winner][0], test)                  # the winner's loss on the test pile

sealed = Sealed(test)
winner, final = choose((1, 2, 8, 32), train, val, sealed)
print("winner:", winner, "| test loss", round(final, 3), "| test pile opened", sealed.opened, "time(s)")
</script>
<script type="text/x-python" data-part="check">
_s = Sealed(test)
_w, _f = choose((1, 2, 8, 32), train, val, _s)
assert _s.opened > 0, "The test pile was never read, so your final number is not a test loss. It should be loss(tried[winner][0], test)."
assert _s.opened == 1, f"The test pile was opened {_s.opened} times. Choosing with it turns it into a second validation pile, and then nothing is left to give you an honest number. Choose by tried[hidden][2]."
assert _w == 2, f"The lowest validation loss belongs to 2 hidden neurons. You chose {_w}. The validation loss is the third item: tried[hidden][2]."
assert abs(_f - 0.607) < 0.002, f"The winner's test loss is 0.607. Yours is {_f:.3f}. Use the winner's network, tried[winner][0], on test."
</script>
<div data-hint>Choose by the validation loss: <code>tried[hidden][2]</code>.</div>
<div data-hint>Then read the test pile once: <code>loss(tried[winner][0], test)</code>.</div>
</py-cell>

Two hidden neurons win with a validation loss of 0.584. The test loss is 0.607, and the network is right on 70% of the test rows. Report the 0.607. The 0.584 was picked for being the lowest of four, so it is a little flattering.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="Training rows teach the network. Validation rows teach you. The test pile teaches nobody.">
  <text x="12" y="32" font-size="20">training rows teach the network</text>
  <text x="12" y="66" font-size="20">validation rows teach you</text>
  <text x="12" y="100" font-size="20">test rows teach nobody</text>
  <path class="ink hl" d="M10 108 Q110 114 214 107"/>
  <text x="232" y="100" font-size="16" class="soft">so look once</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: pure noise.** Flip labels with a probability of 50%. The labels are now coin flips, and there is no rule at all.

<predict-q id="b1-p" kind="choice">

After 100 epochs, how often is the network right on its 100 training rows?

- About 50%
- About 75%
- <span data-correct>Nearly 100%</span>

<div slot="reveal">

Run it and compare with the validation rows.

</div>
</predict-q>

<py-cell id="b1-coins" title="A network that learns coin flips" uses="split_lab">
<script type="text/x-python" data-part="starter">
train, val, test = split3(make_builds(300, flaky=0.5))
net = new_net(16)
print("before: validation loss", round(loss(net, val), 2))
for _ in range(100):
    train_epoch(net, train)
print("after:  validation loss", round(loss(net, val), 2))
print("right on", accuracy(net, train), "of training and", accuracy(net, val), "of validation")
</script>
</py-cell>

<div slot="why">

It is right on 99% of the training rows and 53% of the validation rows. The network has 225 numbers to store 100 yes-or-no answers, and 12 signals per row are plenty to tell the rows apart. So a low training loss never proves that there was something to learn. Large networks do this too: Zhang et al. (2016) report that state-of-the-art image networks "easily fit a random labeling of the training data".

</div>
</break-it>

<break-it id="b2">

**Experiment 2: wear out the validation pile.** Take 200 "models" that only guess. Score each on 20 validation rows, keep the best one, and then score that one on 1,000 test rows.

<predict-q id="b2-p" kind="number" answer="80" tolerance="10">

What percentage of the 20 validation rows does the best of the 200 guessers get right?

<div slot="reveal">

80%. Now run it to see what the test rows say.

</div>
</predict-q>

<py-cell id="b2-guessers" title="The best of 200 guessers" uses="split_lab">
<script type="text/x-python" data-part="starter">
MODELS, SMALL, LARGE = 200, 20, 1000        # try SMALL = 1000 afterwards
r = randoms(9)
val = [next(r) < 0.5 for _ in range(SMALL)]
test = [next(r) < 0.5 for _ in range(LARGE)]
scores = []
for _ in range(MODELS):
    on_val = sum((next(r) < 0.5) == label for label in val) / SMALL
    on_test = sum((next(r) < 0.5) == label for label in test) / LARGE
    scores.append((on_val, on_test))
best = max(scores)
print(f"best on validation: {best[0]:.0%}   the same model on test: {best[1]:.1%}")
</script>
</py-cell>

<div slot="why">

80% on validation, 51.3% on test. No model learned anything. *You* overfitted, by trying 200 things on 20 rows and keeping the luckiest. Every experiment you compare on the validation pile uses it up a little. More validation rows and fewer experiments both help. Only a pile that played no part in the choice shows the damage.

</div>
</break-it>

## In real models

- **GPT-3 was watched this way.** Its paper measures performance during training on "a deduplicated validation split of our training distribution". It reports that the gap between the two "grows only minimally with model size and training time, suggesting that most of the gap comes from a difference in difficulty rather than overfitting". So a gap has a second possible cause: the held-out rows may simply be harder.
- **Fine-tuning is where language models overfit quickly**, because the data is small and is read several times. The InstructGPT paper: "our SFT models overfit on validation loss after 1 epoch". SFT means training on example answers. The authors kept going, for 16 epochs, because more epochs helped human preference ratings "despite this overfitting". They chose the final model with a different score on the validation set. The lesson for you is to validate on what you care about, when you can measure it.
- **A training script does your Step 3.** nanoGPT, a small public GPT trainer, saves a checkpoint `if losses['val'] < best_val_loss or always_save_checkpoint`. The second setting is on by default, so by default it saves the *latest* network and not the best. To prepare web text it holds out a share of only 0.0005 of the documents, because 0.05% of a very large pile is still many rows.
- **The same trap waits when you train nothing.** A prompt tuned on 24 examples is fitted to those 24. See [golden datasets](#/l/11-evals/golden-datasets) and [why benchmarks break](#/l/11-evals/why-benchmarks-break).

## Go deeper

### Capacity: how much can it memorise?

[[Capacity|model-capacity]] is how wide a variety of functions a model can fit. More neurons, more layers and more epochs raise it. The table is Step 4 again:

| Hidden | Numbers in the net | Best epoch | Best validation loss |
|---|---|---|---|
| 1 | 15 | 27 | 0.609 |
| 2 | 29 | 13 | 0.584 |
| 8 | 113 | 4 | 0.607 |
| 32 | 449 | 3 | 0.635 |

The wider nets reach their turn sooner. The four losses are close, though. On 100 validation rows a difference of 0.02 could be luck, so do not read this as "2 is the right width".

The count comes from the shape: each hidden neuron has 12 weights, 1 bias and 1 output weight, and the output has 1 bias. So the total is `hidden × 14 + 1`. For 16 that is 225.

Two symptoms, two directions:

| You see | Name | Try |
|---|---|---|
| Training and validation both bad | Underfitting | More capacity, longer training, a better learning rate, better inputs |
| Training good, validation clearly worse | Overfitting | More data, early stopping, less capacity, [weight decay or dropout](#/l/1-neural-networks/regularisation-and-dropout) |
| Validation better than training | Suspicious | Look for rows in both piles, or a validation pile that is easier |

The old picture says that validation error falls and then rises as capacity grows. Nakkiran et al. (2019) show that for many modern networks "performance first gets worse and then gets better" as the model grows. They call it double descent, and see it over training epochs as well. So "bigger always overfits more" is not a law. Measure.

### More data closes the gap

The same 16-neuron net, 100 epochs, scored on 1,000 fresh rows:

| Training rows | Right on training rows | Right on fresh rows |
|---|---|---|
| 100 | 98% | 64% |
| 300 | 98% | 67% |
| 900 | 88% | 67% |

At 900 rows, 225 numbers can no longer hold every exception, so the training score drops towards the 80% ceiling and the gap shrinks from 34 points to 21. The score on fresh rows hardly moved between 300 and 900. This is one run per size without early stopping, and more rows also mean more training steps in 100 epochs.

### How sure is 61%?

A score on 100 rows is a measurement with noise. The usual size of the error is $\sqrt{p(1-p)/n}$. In code: `(p * (1 - p) / n) ** 0.5`, with `p` the score and `n` the number of rows. For 0.61 and 100 it is 0.049, about 5 points. So 61% against 68% on 100 rows is not solid evidence, while 61% against 100% is. [Sample size and confidence](#/l/11-evals/sample-size-and-confidence) does this properly.

### Rows that know each other

A random split assumes that rows are independent. Often they are not: three retries of one build, ten messages from one customer, two crops of one photo. If one copy lands in training and another in validation, memorising pays off. This is [[data leakage|data-leakage]].

Here every one of 100 builds appears three times, with nearly the same signals and the same label. The third item of a row is the build's number. Split by build, so that all copies stay together.

<py-cell id="d1-groups" title="Harder · split by group" uses="split_lab">
<script type="text/x-python" data-part="starter">
def split_by_group(rows, seed=1):
    ids = shuffled(sorted({build for _, _, build in rows}), seed)
    third = len(ids) // 3
    for_train, for_val = set(ids[:third]), ____
    return [row for row in rows if ____], [row for row in rows if ____]

def score(train, val):
    net = new_net(16)
    for _ in range(100):
        train_epoch(net, [row[:2] for row in train])
    return accuracy(net, [row[:2] for row in val])

rows = retried_builds()
by_row = split3(rows)
print("rows shuffled:  ", score(by_row[0], by_row[1]))
print("builds shuffled:", round(score(*split_by_group(rows)), 2))
</script>
<script type="text/x-python" data-part="solution">
def split_by_group(rows, seed=1):
    ids = shuffled(sorted({build for _, _, build in rows}), seed)
    third = len(ids) // 3
    for_train, for_val = set(ids[:third]), set(ids[third:2 * third])
    return [row for row in rows if row[2] in for_train], [row for row in rows if row[2] in for_val]

def score(train, val):
    net = new_net(16)
    for _ in range(100):
        train_epoch(net, [row[:2] for row in train])
    return accuracy(net, [row[:2] for row in val])

rows = retried_builds()
by_row = split3(rows)
print("rows shuffled:  ", score(by_row[0], by_row[1]))
print("builds shuffled:", round(score(*split_by_group(rows)), 2))
</script>
<script type="text/x-python" data-part="check">
_a, _b = split_by_group(retried_builds())
_shared = {r[2] for r in _a} & {r[2] for r in _b}
assert not _shared, f"{len(_shared)} builds are in both piles. Decide by the build's number, row[2], and give the two piles different ids."
assert len(_a) == 99 and len(_b) == 99, f"33 builds with 3 rows each is 99 rows per pile. Yours hold {len(_a)} and {len(_b)}. The validation ids are ids[third:2 * third]."
</script>
<div data-hint>Cut the list of ids, not the list of rows: <code>set(ids[third:2 * third])</code>.</div>
<div data-hint>A row belongs to training if <code>row[2] in for_train</code>.</div>
</py-cell>

Shuffling rows gives 85%, shuffling builds gives 61%. The 85% should have made you suspicious before any investigation: 80% is about the best anyone can do on new builds. When you know a ceiling, a score above it means a leak. In the row split, 47 builds had copies in both piles.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="Three copies of build 7 spread over training and validation is a mistake. All three copies in one pile is right.">
  <text x="12" y="34" font-size="19">train: 7 7    validation: 7</text>
  <path class="ink no" d="M8 29 L250 24"/>
  <text x="266" y="34" font-size="14.5" class="soft">remembering looks like skill</text>
  <text x="12" y="88" font-size="19">train: 7 7 7    validation: 9 9 9</text>
  <path class="ink hl" d="M10 97 Q130 104 276 96"/>
  <text x="12" y="120" font-size="16" class="soft">split the builds, then collect their rows</text>
</svg>
</figure>

Time is a group too. If the model will be used on next month's builds, hold out the latest months, one for validation and one for test, and train on the months before them. A shuffle would let it learn from the future. The group rule and the time rule can clash, when one customer or build has rows on both sides of the cut. This lesson gives no single answer for that: decide which risk matters more for your use, and say what you chose. [Test-set leakage](#/l/5-training/test-set-leakage) covers the version for language models.

### When 300 rows are all you have

[[Cross-validation]] reuses them. Cut the rows into `k` parts, called folds. Train `k` times, each time holding out another fold, and average the scores. Every row is judged once by a network that never saw it.

<py-cell id="d2-folds" title="Harder · k folds" uses="split_lab">
<script type="text/x-python" data-part="starter">
def folds(rows, k):
    """k pairs (train, held_out). Every row is held out exactly once."""
    rows, pairs = shuffled(rows, 1), []
    for i in range(k):
        held_out = ____                                       # every k-th row, starting at i
        train = [row for j, row in enumerate(rows) if ____]   # all the others
        pairs.append((train, held_out))
    return pairs

scores = []
for train, held_out in folds(LOG, 5):
    net = new_net(2)
    for _ in range(13):
        train_epoch(net, train)
    scores.append(accuracy(net, held_out))
print([round(s, 2) for s in scores], "average", round(sum(scores) / 5, 3))
</script>
<script type="text/x-python" data-part="solution">
def folds(rows, k):
    """k pairs (train, held_out). Every row is held out exactly once."""
    rows, pairs = shuffled(rows, 1), []
    for i in range(k):
        held_out = rows[i::k]                                     # every k-th row, starting at i
        train = [row for j, row in enumerate(rows) if j % k != i]   # all the others
        pairs.append((train, held_out))
    return pairs

scores = []
for train, held_out in folds(LOG, 5):
    net = new_net(2)
    for _ in range(13):
        train_epoch(net, train)
    scores.append(accuracy(net, held_out))
print([round(s, 2) for s in scores], "average", round(sum(scores) / 5, 3))
</script>
<script type="text/x-python" data-part="check">
_pairs = folds(LOG, 5)
_seen = [id(row) for _, held in _pairs for row in held]
assert len(_seen) == 300 and len(set(_seen)) == 300, f"Every row should be held out exactly once. {len(set(_seen))} different rows were held out, in {len(_seen)} places. Use rows[i::k]."
for _t, _h in _pairs:
    assert not {id(r) for r in _t} & {id(r) for r in _h}, "A row is in the training part and in the held-out part of the same fold. Keep the rows with j % k != i."
    assert len(_t) == 240, f"With 5 folds each training part has 240 rows. Yours has {len(_t)}."
</script>
<div data-hint>A slice with a step: <code>rows[i::k]</code> takes rows i, i + k, i + 2k and so on.</div>
<div data-hint>Row <code>j</code> is held out when <code>j % k == i</code>.</div>
</py-cell>

The price is `k` trainings, which is why nobody does this with a large language model. It also does not replace the test pile: settings chosen by cross-validation are still chosen. Here we took width 2 and 13 epochs from Step 4, whose choice already used some of these rows, so read the average as an exercise and not as a clean result.

### Fitting after the split

Any number computed from data belongs to training. If you scale inputs by their average, compute the average on the training rows and apply it to the others. The same holds for filling in missing values and for choosing which columns to keep. Done on all rows before the split, each of these leaks a little.

### The same training step in NumPy

We did not run this cell with the real NumPy: the machine this page was written on does not have it. We tried it only with a small imitation of the calls it makes. It does one full-batch step at a time, so its numbers will differ from the ones above. Expect a training loss that falls and a validation loss that turns.

<py-cell id="d3-numpy" title="Optional · the network in NumPy" uses="split_lab" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

train, val, _ = split3(LOG)
def table(rows):
    return np.array([x for x, _ in rows]), np.array([float(y) for _, y in rows])

X, y = table(train)
Xv, yv = table(val)
start = new_net(16)
W, B, v, c = np.array(start["W"]), np.array(start["B"]), np.array(start["v"]), 0.0

def forward_np(X):
    h = np.tanh(X @ W.T + B)                       # (rows, 16)
    return h, 1 / (1 + np.exp(-(h @ v + c)))       # (rows,)

def loss_np(X, y):
    p = forward_np(X)[1]
    return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))

for step in range(201):
    if step % 20 == 0:
        print(step, round(loss_np(X, y), 2), round(loss_np(Xv, yv), 2))
    h, p = forward_np(X)
    e = (p - y) / len(y)                           # slope for the output score
    m = np.outer(e, v) * (1 - h * h)               # slope for the hidden scores
    v, c = v - 0.5 * (h.T @ e), c - 0.5 * float(e.sum())
    W, B = W - 0.5 * (m.T @ X), B - 0.5 * m.sum(axis=0)
</script>
</py-cell>

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Validation score too good to be true | The same or related rows in both piles | Intersect the ids. Split by group |
| Great validation, bad production | Production rows differ from the log, or the split ignored time | Hold out the newest period |
| The "best" checkpoint scores like the last one | A reference was kept instead of a copy | Score the saved network again after training |
| Validation loss rises, accuracy does not | The network gets more certain where it is wrong | Normal in overfitting. Decide which one your product feels |
| The split changes between runs | No fixed seed, or new rows shift the shuffle | Assign by a hash of the row's id |

The last fix is worth stealing: `hash_of(id) % 100 < 80` puts a row in training for ever, whatever rows arrive later. Use a stable hash such as SHA-256. Python's built-in `hash` changes for strings from one process to the next.

### Interview questions

**Training loss is 0.10 and validation loss is 1.09. What do you do first?** Check the split for a mismatch or a leak, then plot both curves and find the turn. Restore the network from the turn. Then try more data, and less capacity or regularisation.

**Why not tune on the test set, if you are careful?** Each comparison picks partly for luck. Our best of 200 guessers scored 80% on 20 rows and 51.3% on 1,000 others.

**Validation loss rises while validation accuracy stays flat. Is that overfitting?** Yes. Accuracy asks only which side of 50% the answer is on. Cross-entropy also charges for being sure and wrong.

**How large should the validation pile be?** Large enough to see the difference you care about. On 100 rows the error is about 5 points, on 10,000 about 0.5. A share such as 20% matters less than the count.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="validation loss turns up while training loss falls">What do the two loss curves look like when a network starts to overfit?<div slot="answer">The training loss keeps falling. The validation loss stops falling and rises. In our run it turned at epoch 5.</div></recall-q>
<recall-q id="r2" answer="the validation pile was used to choose">Why do you need a test pile when you already have a validation pile?<div slot="answer">You chose the epoch and the settings with the validation pile, so its best score is partly luck. The test pile played no part in any choice.</div></recall-q>
<recall-q id="r3" answer="split by group">One customer has ten rows in your data. How do you split?<div slot="answer">By customer: all ten rows go into the same pile. Otherwise memorising that customer looks like skill. In our example it lifted 61% to 85%.</div></recall-q>
</recall-set>

## Resources

<res-list ids="goodfellow-ml-basics,zhang-rethinking-generalization,sklearn-cross-validation"></res-list>

Next: [weight initialisation](#/l/1-neural-networks/weight-initialisation), about where training starts. Why does the gap shrink when you hold the weights small? That is [weight decay and dropout](#/l/1-neural-networks/regularisation-and-dropout).
