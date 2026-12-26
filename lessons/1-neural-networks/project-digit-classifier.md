---
id: 1-neural-networks/project-digit-classifier
title: Project: a classifier, trained and debugged
build: A network that reads digits, with a split by writer, checks before the first training run, a held-out curve that picks the round to keep, an error analysis that says what to do next, and a learning curve that proves it.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["softmax", "slope-by-nudging"]
widget: project-digit-classifier
sources:
  - Karpathy, A Recipe for Training Neural Networks | https://karpathy.github.io/2019/04/25/recipe/ | 2019-04-25
  - UCI Machine Learning Repository, Optical Recognition of Handwritten Digits | https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits | opened 2026-12-26
  - Northcutt, Athalye and Mueller, Pervasive Label Errors in Test Sets Destabilize Machine Learning Benchmarks | https://arxiv.org/abs/2103.14749 | 2021
---

Your network reads digits and gets 92.5% right. Your manager asks: "What do you need to make it better?" More neurons? Longer training? More data? This project is about answering that with evidence. The network itself takes twenty lines. The work is in the split, the checks and the wrong answers.

### What runs on this page

- **Generated digits.** A program draws them, on 8 by 8 pixels, from a few strokes. No person wrote them, and we use no public data set. Each made-up "writer" has a slant, a width, a pen and habits, such as a bar through the 7. So we know the cause of every difficulty, which you never do with real handwriting.
- **A network in plain Python**: 64 inputs, 16 hidden neurons, 10 outputs. That makes 1,210 numbers to train. It trains in your browser in a few seconds. Another machine may differ from our numbers by a picture or two.

## Predict

30 writers gave 600 pictures to train on. On 400 pictures by 20 *other* writers the network gets 91.0% after 8 rounds. You may multiply one thing by four.

<predict-q id="p-week" kind="choice">

Which one helps most?

- Neurons: 64 instead of 16
- Training: 32 rounds instead of 8
- <span data-correct>Data: 120 writers instead of 30</span>

<div slot="reveal">

**The writers.** 4 times the neurons gives 93.0%, 4 times the rounds 93.5%, and 4 times the writers **96.8%**. The network already gets 99.7% of its *own* pictures right. It does not lack power or practice. It lacks variety. By the end you can read that from the curves before you spend the week.

</div>
</predict-q>

## Play

The network is trained again with every change. Try these:

1. The first picture is a 2 that is taken for a 3. Find a number of writers with which it is read as a 2, with a large share.
2. Go to a picture that is read correctly and press **Right →** once, then again. What does the network say?
3. Clear the picture and draw your own digit. Is it read as well as the generated ones? Why might it not be?

<digit-desk id="dd"></digit-desk>

The player takes your picture through one step of training. It stops once to ask you something.

<flow-player flow="one-picture-step" input-from="#dd" title="One picture, one step"></flow-player>

## The idea

### Ten outputs instead of one

In [the MLP lesson](#/l/1-neural-networks/an-mlp) one output said yes or no. Here ten outputs give one score per digit, and [[softmax]] turns the scores into ten shares that add up to 1. The loss is [[cross-entropy]]: minus the logarithm of the share that the *right* digit got.

<catch-up id="softmax">

In this lesson: ten scores become ten shares. A network that knows nothing gives every digit about 0.1.

</catch-up>

Working backwards starts with a very short formula. For each of the ten scores, the slope of the loss is

`share − 1` for the right digit, and `share − 0` for the others.

If the right digit has a share of 0.22, its score is pushed up with 0.78. If it already has 0.99, it is hardly pushed at all.

### Split by writer

Two sevens by one person look alike. If one is in training and the other in the test, the test asks "do you know this person's 7?" But in production the question is "can you read a stranger?" So whole *writers* go into one set:

| Set | Writers | Pictures | Used for |
|---|---|---|---|
| Training | 1–30 | 600 | changing the weights |
| [[Validation|validation-set]] | 31–50 | 400 | every decision on this page |
| [[Test|test-set]] | 51–80 | 600 | one look, at the end |

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="Writers 1 to 30 train, 31 to 50 decide, 51 to 80 wait. Never cut through a writer.">
  <path class="ink" d="M14 60 L286 60 L286 104 L14 104 Z M118 60 L118 104 M190 60 L190 104"/>
  <text x="38" y="88" font-size="17">train</text>
  <text x="126" y="88" font-size="17">decide</text>
  <text x="214" y="88" font-size="17">wait</text>
  <text x="14" y="42" font-size="16" class="soft">writers 1–30, 31–50, 51–80</text>
  <text x="14" y="146" font-size="18">never cut through a writer</text>
  <path class="ink hl" d="M14 156 C80 162 150 152 214 158"/>
</svg>
</figure>

### A network with a bug still trains

Ordinary code with a bug crashes or fails a test. Karpathy's recipe says it in one heading: "Neural net training fails silently." A wrong line may cost you 30 points, and all you see is a mediocre score. So you test the machinery *before* the real run:

1. **The loss at the start.** Ten equal shares of 0.1 give −ln 0.1 = 2.303, which is ln 10. For any number of classes, expect ln(classes). Anything far from it means a bug in the start, the softmax or the labels.
2. **A handful of pictures.** A working network can learn ten pictures by heart. If it cannot, do not give it 600.

<predict-q id="i-start" kind="number" answer="1.386" tolerance="0.01">

Another network sorts messages into 4 classes. What should its loss be before training? (ln 4 = 1.386, ln 10 = 2.303)

<div slot="reveal">

**1.386**: −ln (1/4) = ln 4. If you see 8 instead, the untrained network is already very sure of wrong answers. Its starting weights are too large.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**.

### Step 1: the training step, and two checks

`forward(net, image)` gives the hidden answers and the ten shares. `net["V"][k]` holds the weights into output `k`, `net["W"][j]` those into hidden neuron `j`. After this step the supplied `train` uses *your* function.

<py-cell id="s1-learn" title="Step 1 · learn from one picture" uses="digit_lab">
<script type="text/x-python" data-part="starter">
def learn_one(net, image, digit, rate):
    hidden, shares = forward(net, image)
    blame = ____                                            # slope of the loss for each of the ten scores
    back = [sum(blame[k] * net["V"][k][j] for k in range(10)) for j in range(len(hidden))]
    for k in range(10):
        net["V"][k] = [v - rate * blame[k] * h for v, h in zip(net["V"][k], hidden)]
        net["C"][k] -= rate * blame[k]
    for j, h in enumerate(hidden):
        if h > 0:                                           # a silent neuron gets no blame
            net["W"][j] = ____                              # each weight's slope: back[j] * its pixel
            net["B"][j] -= rate * back[j]

ten = write_digits(1, 1)                                    # one writer, each digit once
show([image for image, digit, _ in ten[:6]], range(6))
net = new_net(16)
print("loss before training:", round(mean_loss(net, ten), 3))
train(net, ten, 60)
print("after 60 passes over ten pictures:", round(mean_loss(net, ten), 3), "right:", right(net, ten))
</script>
<script type="text/x-python" data-part="solution">
def learn_one(net, image, digit, rate):
    hidden, shares = forward(net, image)
    blame = [s - (k == digit) for k, s in enumerate(shares)]    # slope of the loss for each of the ten scores
    back = [sum(blame[k] * net["V"][k][j] for k in range(10)) for j in range(len(hidden))]
    for k in range(10):
        net["V"][k] = [v - rate * blame[k] * h for v, h in zip(net["V"][k], hidden)]
        net["C"][k] -= rate * blame[k]
    for j, h in enumerate(hidden):
        if h > 0:                                           # a silent neuron gets no blame
            net["W"][j] = [w - rate * back[j] * v for w, v in zip(net["W"][j], image)]    # slope: back[j] * its pixel
            net["B"][j] -= rate * back[j]

ten = write_digits(1, 1)                                    # one writer, each digit once
show([image for image, digit, _ in ten[:6]], range(6))
net = new_net(16)
print("loss before training:", round(mean_loss(net, ten), 3))
train(net, ten, 60)
print("after 60 passes over ten pictures:", round(mean_loss(net, ten), 3), "right:", right(net, ten))
</script>
<script type="text/x-python" data-part="check">
_x, _d, _ = write_digits(2, 1)[3]
_n, _old = new_net(4, 3), new_net(4, 3)
_before = mean_loss(_n, [(_x, _d)])
learn_one(_n, _x, _d, 0.001)
assert mean_loss(_n, [(_x, _d)]) < _before, "The loss went up after a step. Check the sign of blame: the share minus 1 for the right digit, the share itself for the others."
_nudged = new_net(4, 3)
_j = max(range(4), key=lambda j: forward(_old, _x)[0][j])
_i = min((i for i in range(64) if _x[i] > 0), key=lambda i: _x[i])
_nudged["W"][_j][_i] += 1e-5
_slope = (mean_loss(_nudged, [(_x, _d)]) - _before) / 1e-5
_yours = (_old["W"][_j][_i] - _n["W"][_j][_i]) / 0.001
assert _yours != 0, "The hidden layer did not move. Its weights need a step too: w - rate * back[j] * pixel."
assert abs(_yours - _slope) < 1e-3, f"Nudging one hidden weight says its slope is {_slope:.4f}. Your step used {_yours:.4f}. Multiply back[j] by the pixel, and by the rate."
assert right(net, ten) == 1.0, "Ten pictures should be learned by heart in 60 passes."
</script>
<div data-hint><code>s - (k == digit)</code> for each share. In Python, <code>True</code> counts as 1.</div>
<div data-hint><code>[w - rate * back[j] * v for w, v in zip(net["W"][j], image)]</code></div>
</py-cell>

2.30 before, 100% after. Both checks pass, so the machinery works. The hidden check also compared one of your slopes with a nudge, as in [the backprop lessons](#/l/1-neural-networks/backprop-build-micrograd-2).

### Step 2: train, watch, keep the best

After each round, measure the loss on the training pictures *and* on the validation pictures. Keep a copy of the network from the round where the validation loss is lowest ([[early stopping|early-stopping]]). The rate falls from 0.1 to almost 0, a simple [schedule](#/l/1-neural-networks/learning-rate-schedules).

<py-cell id="s2-watch" title="Step 2 · a training run you can read" uses="digit_lab" needs="s1-learn">
<script type="text/x-python" data-part="starter">
import copy

TRAIN, VAL = many(range(1, 31)), many(range(31, 51))        # whole writers, 20 pictures each

def train_and_watch(net, examples, held, rounds, rate=0.1):
    roll, history, best = dice(104736), [], None
    for k in range(rounds):
        for image, digit, _ in shuffled(examples, roll):
            learn_one(net, image, digit, rate * (1 - k / rounds))
        history.append((mean_loss(net, examples), ____))
        if ____:                                            # is this the lowest held-out loss so far?
            best = copy.deepcopy(net)                       # a real copy: net itself keeps changing
    return best, history

last = new_net(16)
kept, history = train_and_watch(last, TRAIN, VAL, 8)
for k, (own, held) in enumerate(history, 1):
    print(f"round {k}: own {own:.3f}  held out {held:.3f}", "#" * round(40 * held))
print(f"kept: {right(kept, VAL):.1%} on held-out writers.  last round: {right(last, VAL):.1%}")
</script>
<script type="text/x-python" data-part="solution">
import copy

TRAIN, VAL = many(range(1, 31)), many(range(31, 51))        # whole writers, 20 pictures each

def train_and_watch(net, examples, held, rounds, rate=0.1):
    roll, history, best = dice(104736), [], None
    for k in range(rounds):
        for image, digit, _ in shuffled(examples, roll):
            learn_one(net, image, digit, rate * (1 - k / rounds))
        history.append((mean_loss(net, examples), mean_loss(net, held)))
        if history[-1][1] == min(h for _, h in history):    # is this the lowest held-out loss so far?
            best = copy.deepcopy(net)                       # a real copy: net itself keeps changing
    return best, history

last = new_net(16)
kept, history = train_and_watch(last, TRAIN, VAL, 8)
for k, (own, held) in enumerate(history, 1):
    print(f"round {k}: own {own:.3f}  held out {held:.3f}", "#" * round(40 * held))
print(f"kept: {right(kept, VAL):.1%} on held-out writers.  last round: {right(last, VAL):.1%}")
</script>
<script type="text/x-python" data-part="check">
_n = new_net(16)
_b, _h = train_and_watch(_n, TRAIN[:100], VAL[:100], 6)
assert len(_h) == 6 and all(len(p) == 2 for p in _h), "Append one pair per round: the loss on the training pictures and the loss on the held-out ones."
assert abs(_h[-1][1] - mean_loss(_n, TRAIN[:100])) > 1e-9, "Both numbers come from the training pictures. The second one is mean_loss(net, held)."
assert abs(_h[-1][1] - mean_loss(_n, VAL[:100])) < 1e-9, "The second number should be the loss on `held` after the round."
_low = min(h for _, h in _h)
assert _b is not None, "No network was kept. In the first round the loss is always the lowest so far."
assert abs(mean_loss(_b, VAL[:100]) - _low) < 1e-9, f"The lowest held-out loss was {_low:.3f}, but the network you kept has {mean_loss(_b, VAL[:100]):.3f}. Compare the held-out loss, the second number, with the smallest one so far."
assert abs(mean_loss(kept, VAL) - min(h for _, h in history)) < 1e-9, f"The network you kept has a held-out loss of {mean_loss(kept, VAL):.3f}, and the lowest was {min(h for _, h in history):.3f}. Copy the network only when this round's held-out loss is the lowest so far, not in every round."
</script>
<div data-hint>The second number: <code>mean_loss(net, held)</code>.</div>
<div data-hint><code>history[-1][1] == min(h for _, h in history)</code></div>
</py-cell>

Read the two columns. The own loss falls to 0.025. The held-out loss reaches **0.210 in round 4**, then goes up and stays near 0.27. From there on, the network learns its 30 writers by heart. Round 4 is kept: **92.5%**, against 91.0% at the end. (1.5 points are 6 pictures, so do not read much into them.)

### Step 3: read the mistakes

30 of 400 are wrong. *Which* 30? Count them along everything you know about a picture.

<py-cell id="s3-errors" title="Step 3 · where are the mistakes?" uses="digit_lab" needs="s1-learn,s2-watch">
<script type="text/x-python" data-part="starter">
def mistakes_by(net, examples, key):
    """{group: (wrong, all)}, the group with the largest share of mistakes first."""
    counts = {}
    for example in examples:
        image, digit, writer = example
        wrong, total = counts.get(key(example), (0, 0))
        counts[key(example)] = ____
    return dict(sorted(counts.items(), key=lambda item: ____))

print("by digit: ", mistakes_by(kept, VAL, lambda e: e[1]))
print("by writer:", list(mistakes_by(kept, VAL, lambda e: e[2]).items())[:5])
middle = sorted(sum(image) for image, _, _ in VAL)[200]
print("by ink:   ", mistakes_by(kept, VAL, lambda e: "thin pen" if sum(e[0]) < middle else "thick pen"))
bad = [e for e in VAL if guess(kept, e[0]) != e[1]]
show([e[0] for e in bad[:12]], [f"{e[1]} read as {guess(kept, e[0])}" for e in bad[:12]])
</script>
<script type="text/x-python" data-part="solution">
def mistakes_by(net, examples, key):
    """{group: (wrong, all)}, the group with the largest share of mistakes first."""
    counts = {}
    for example in examples:
        image, digit, writer = example
        wrong, total = counts.get(key(example), (0, 0))
        counts[key(example)] = (wrong + (guess(net, image) != digit), total + 1)
    return dict(sorted(counts.items(), key=lambda item: -item[1][0] / item[1][1]))

print("by digit: ", mistakes_by(kept, VAL, lambda e: e[1]))
print("by writer:", list(mistakes_by(kept, VAL, lambda e: e[2]).items())[:5])
middle = sorted(sum(image) for image, _, _ in VAL)[200]
print("by ink:   ", mistakes_by(kept, VAL, lambda e: "thin pen" if sum(e[0]) < middle else "thick pen"))
bad = [e for e in VAL if guess(kept, e[0]) != e[1]]
show([e[0] for e in bad[:12]], [f"{e[1]} read as {guess(kept, e[0])}" for e in bad[:12]])
</script>
<script type="text/x-python" data-part="check">
_net = new_net(2, 5)
_e = [([0.0] * 64, d, w) for d, w in ((0, "a"), (0, "a"), (0, "b"), (1, "b"), (1, "c"), (0, "a"), (0, "a"))]
_says = guess(_net, [0.0] * 64)
assert _says == 0, "Keep the supplied guess function: this check relies on it."
_m = mistakes_by(_net, _e, lambda e: e[2])
assert _m.get("a") != (4, 4), "You counted the right answers. A mistake is guess(net, image) != digit."
assert _m == {"a": (0, 4), "b": (1, 2), "c": (1, 1)}, f"Group a has 0 mistakes in 4, b has 1 in 2, c has 1 in 1. Yours says {_m}. Return (wrong so far, plus this one if it is wrong, and total + 1)."
assert list(_m) == ["c", "b", "a"], f"Sort by the share, wrong / all, the largest first: c, b, a. Yours is {list(_m)}. A group with many pictures always has more mistakes, so the plain count misleads."
</script>
<div data-hint><code>(wrong + (guess(net, image) != digit), total + 1)</code></div>
<div data-hint>The share is <code>item[1][0] / item[1][1]</code>. A minus in front puts the largest first.</div>
</py-cell>

By digit the mistakes are spread: 4 has the most, 6 of 40. By **writer** they are not. Writers 41 and 45 are 2 of 20, and make **11 of the 30 mistakes**. We can look up why, because we made them: 41 has nearly the thinnest pen we allow and a strong slant.

So the mistakes come from *styles the network has not seen*, rather than from one hard digit. That is a guess with a prediction: more writers should help.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="30 mistakes. By digit: spread out. By writer: 2 of 20 writers make 11 of them. So look for strange styles, not for a hard digit.">
  <text x="14" y="34" font-size="18">30 mistakes</text>
  <path class="ink" d="M112 28 L160 28 M150 21 L162 28 L150 35"/>
  <text x="174" y="34" font-size="18">by digit: spread out</text>
  <path class="ink" d="M112 38 C126 70 140 78 160 80 M149 71 L162 80 L149 86"/>
  <text x="174" y="86" font-size="18">by writer: 2 of 20 make 11</text>
  <path class="ink hl" d="M250 94 C300 98 350 92 392 96"/>
  <text x="174" y="130" font-size="16" class="soft">missing styles, not a hard digit</text>
</svg>
</figure>

### Step 4: the learning curve

Test the guess before you collect anything. Train on 5, 10, 20 and 40 writers, always with the same network, and measure on the same validation set. That is a [[learning curve|learning-curve]]. If it still climbs at the right end, more data will help.

<py-cell id="s4-curve" title="Step 4 · is it worth collecting more?" uses="digit_lab">
<script type="text/x-python" data-part="starter">
VAL = many(range(31, 51))

def one_point(writers):
    """Train on this many writers. Returns the share right on their own pictures, and on the held-out ones."""
    examples = many(range(101, 101 + writers))
    net = train(new_net(16), examples, max(6, 120 // writers))    # small sets get more passes
    return ____

points = {}
for writers in (5, 10, 20, 40):
    points[writers] = one_point(writers)
    own, held = points[writers]
    print(f"{writers:>3} writers: own {own:.1%}  held out {held:.1%}  gap {own - held:.1%}")
</script>
<script type="text/x-python" data-part="solution">
VAL = many(range(31, 51))

def one_point(writers):
    """Train on this many writers. Returns the share right on their own pictures, and on the held-out ones."""
    examples = many(range(101, 101 + writers))
    net = train(new_net(16), examples, max(6, 120 // writers))    # small sets get more passes
    return right(net, examples), right(net, VAL)

points = {}
for writers in (5, 10, 20, 40):
    points[writers] = one_point(writers)
    own, held = points[writers]
    print(f"{writers:>3} writers: own {own:.1%}  held out {held:.1%}  gap {own - held:.1%}")
</script>
<script type="text/x-python" data-part="check">
assert len(points[5]) == 2, "Return two numbers: the share right on the training pictures, then on VAL."
assert points[5][0] >= points[5][1], "The two numbers are swapped: first its own pictures, then the held-out ones."
assert points[5][0] != points[5][1], "Both numbers come from the same pictures. The second one is right(net, VAL)."
assert points[40][1] > points[5][1] + 0.05, f"With 40 writers the held-out share should be clearly higher than with 5. Yours: {points[5][1]:.1%} and {points[40][1]:.1%}. Always measure on VAL."
</script>
<div data-hint>The supplied <code>right(net, examples)</code> gives the share.</div>
</py-cell>

**82.5%, 87.5%, 92.8%, 96.0%.** Still climbing, and the gap shrinks from 17.5 points to 2.5. That is your answer to the manager: *more writers*. The Predict numbers above came from the same kind of run, with 120 writers at 96.8%.

## Break it

<break-it id="b1">

**Experiment 1: shuffle first, split later.** Take 10 writers with 60 pictures each. Shuffle all 600 pictures, train on 480 and test on the other 120. It is what a default splitting function does.

<predict-q id="b1-p" kind="choice">

The test says 98%. What does the same network get on strangers?

- About 98%: 120 pictures are enough to tell
- About 93%
- <span data-correct>About 83%</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · split by picture" uses="digit_lab">
<script type="text/x-python" data-part="starter">
pictures = shuffled(many(range(1, 11), 6), dice(5))         # 10 writers, each digit 6 times
net = train(new_net(16), pictures[:480], 5)

print(f"120 other pictures by the same writers: {right(net, pictures[480:]):.1%}")
print(f"400 pictures by 20 new writers:         {right(net, many(range(31, 51))):.1%}")
</script>
</py-cell>

<div slot="why">

**98.3% and 83.0%.** Every test picture has close relatives in the training set, by the same hand. This is [[data leakage|data-leakage]], and nothing warns you: the code is correct, the score is excellent.

Ask what will be new in production. A new customer? Split by customer. Next month? Split by time. The [lesson on splits](#/l/1-neural-networks/overfitting-and-splits) has you write such a split yourself.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: move the picture by one pixel.** For you, a 5 one pixel further to the right is still a 5. Take the trained network and move all 400 validation pictures.

<predict-q id="b2-p" kind="choice">

It got 91.0%. What is left after one pixel to the right?

- About 90%
- About 78%
- <span data-correct>About 63%</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one pixel" uses="digit_lab">
<script type="text/x-python" data-part="starter">
held = many(range(31, 51))
net = train(new_net(16), many(range(1, 31)), 8)

for name, x, y in (("in place", 0, 0), ("1 right", 1, 0), ("1 left", -1, 0), ("1 down", 0, 1), ("1 up", 0, -1), ("2 right", 2, 0)):
    print(f"{name:<9} {right(net, [(moved(image, x, y), digit) for image, digit, _ in held]):.1%}")
</script>
</py-cell>

<div slot="why">

**63%, 59%, 46%, 42%, and 17% for two pixels.** The network has a separate weight for every pixel. To it, the pixel next door is an unrelated input. Nothing in it says that a picture may slide. All training digits were near the middle, so it learned "ink *here*".

Your validation set did not show this either: its digits were near the middle too. A held-out set only finds the problems it contains.

The repair is [[data augmentation|data-augmentation]]: train on moved copies as well. In the lesson's script every picture appears in 9 places, and the network has 32 neurons. It then gets 94.0% in place and 92.5% to 94.8% when moved. That took 54,000 training steps instead of 4,800, too many for this page.

</div>
</break-it>

## In real models

- **Real digits were split by writer too.** The digits set in the UCI repository also has 8 by 8 pixels. Of its 43 people, "30 contributed to the training set and different 13 to the test set".
- **Look at the data first.** Karpathy's recipe starts by not touching any network code and reading the data. He reports finding duplicates and "corrupted images / labels" that way. He calls more real training data "by far" the best way to fight overfitting.
- **Test sets contain mistakes.** A 2021 study checked the test sets of ten well-known data sets, and estimated at least 3.3% wrong labels on average. In MNIST, the classic handwritten digits, it found 15 among 10,000. In ImageNet's validation set it was at least 6%.
- **The same moves with a language model.** Swap "writer" for "customer" and "picture" for "conversation". Split by customer, read the wrong answers, count them by group, and only then choose between a new prompt, a larger model or more examples.

**What to do with this as an engineer**

1. Before the first long run: the starting loss, and ten examples learned by heart.
2. Split by whatever will be new in production.
3. Set a simple baseline to compare with. Here, copying the nearest picture beats our network.
4. Count mistakes by group before you propose a repair.
5. Draw the learning curve before you ask for a labelling budget.

## Go deeper

### The test set, opened once

All decisions are made, so now we may look. The lesson's script does it at the end, on 600 pictures by 30 writers that played no part on this page so far. (To be honest: test scores were also on the screen while this lesson's settings were being tried. So our number is less clean than yours should be.)

| Model | Right of 600 | Share | Numbers to keep |
|---|---|---|---|
| First network, 30 writers | 547 | 91.2% | 1,210 |
| Same network, 120 writers | 582 | **97.0%** | 1,210 |
| Nearest picture, 30 writers | 578 | 96.3% | 38,400 |
| Nearest picture, 120 writers | 595 | **99.2%** | 153,600 |

Do not skip the last line. "Find the most similar training picture and copy its label" beats our network, as in the [baseline lesson](#/l/1-neural-networks/baseline-first). It profits from more writers as well. What the network has to offer is size: 1,210 numbers instead of 153,600, and an answer without comparing 2,400 pictures. On real photographs, where the same thing never fills the same pixels twice, comparing pixel by pixel stops working. We did not run that.

### Why the slope is share − truth

Let $z_k$ be the scores and $p_k = e^{z_k} / \sum_i e^{z_i}$ the shares. With the right digit $t$, the loss is

$$L = -\ln p_t = -z_t + \ln \sum_i e^{z_i}$$

Move one score $z_k$ a little. The second part changes by $e^{z_k} / \sum_i e^{z_i} = p_k$. The first part changes by −1 if $k = t$, and not at all otherwise. Together:

$$\frac{\partial L}{\partial z_k} = p_k - [k = t]$$

The ten slopes add up to 0: what the right digit gains, the others lose. It is the same result as for the single yes/no output in [logistic regression](#/l/1-neural-networks/logistic-regression), where it was `p − label`.

### Reading two curves

| Own pictures | Held-out pictures | It lacks | Try |
|---|---|---|---|
| bad | equally bad | power, or it has a bug | the ten-picture check, then more neurons, more rounds |
| very good | much worse | variety | more *different* data, moved copies, [regularisation](#/l/1-neural-networks/regularisation-and-dropout) |
| very good | nearly as good | nothing you can see here | a harder or more realistic held-out set |
| jumps up and down | jumps too | a calmer step | a lower rate, or a falling one |

Ours was the second row: 99.7% against 91.0%. Four times the neurons did help a little, to 93.0%. The table shows where to look first, not a law.

<figure class="hand-note">
<svg viewBox="0 0 440 180" role="img" aria-label="Learning curve: own pictures stay near 100 percent, held-out pictures climb from 82 to 96 as writers go from 5 to 40. The gap closes. Still climbing means collect more.">
  <path class="ink" d="M34 14 L34 136 L420 136"/>
  <path class="ink" d="M60 26 L160 26 L260 34 L360 30"/>
  <path class="ink hl" d="M60 112 L160 88 L260 62 L360 42"/>
  <text x="76" y="54" font-size="16">own</text>
  <text x="206" y="104" font-size="16">held out: 82 → 96%</text>
  <text x="54" y="156" font-size="15" class="soft">5</text><text x="152" y="156" font-size="15" class="soft">10</text><text x="252" y="156" font-size="15" class="soft">20</text><text x="342" y="156" font-size="15" class="soft">40 writers</text>
  <text x="60" y="176" font-size="16">still climbing → collect more</text>
</svg>
</figure>

### Exercise: answer only when sure

A network that reads digits on forms need not answer every time. Unsure cases can go to a person. Take the largest share as "how sure", and answer only above a limit.

<py-cell id="d1-sure" title="Exercise · how many can it decide alone?" uses="digit_lab" needs="s1-learn,s2-watch">
<script type="text/x-python" data-part="starter">
def with_limit(net, examples, limit):
    """(how many it answers, how many of those are wrong)"""
    answered = wrong = 0
    for image, digit, _ in examples:
        shares = forward(net, image)[1]
        if ____:
            answered += 1
            wrong += ____
    return answered, wrong

for limit in (0, 0.6, 0.9, 0.99):
    answered, wrong = with_limit(kept, VAL, limit)
    print(f"limit {limit:<4}: answers {answered} of 400, {wrong} wrong, {400 - answered} to a person")
</script>
<script type="text/x-python" data-part="solution">
def with_limit(net, examples, limit):
    """(how many it answers, how many of those are wrong)"""
    answered = wrong = 0
    for image, digit, _ in examples:
        shares = forward(net, image)[1]
        if max(shares) >= limit:
            answered += 1
            wrong += shares.index(max(shares)) != digit
    return answered, wrong

for limit in (0, 0.6, 0.9, 0.99):
    answered, wrong = with_limit(kept, VAL, limit)
    print(f"limit {limit:<4}: answers {answered} of 400, {wrong} wrong, {400 - answered} to a person")
</script>
<script type="text/x-python" data-part="check">
_all = with_limit(kept, VAL, 0)
assert _all[0] == 400, f"With a limit of 0 it answers all 400. Yours answers {_all[0]}. Compare the largest share with the limit."
assert _all[1] == sum(guess(kept, i) != d for i, d, _ in VAL), f"Without a limit the mistakes are the ones from step 3. Yours counts {_all[1]}. A mistake: the digit with the largest share is not the true one."
_some = with_limit(kept, VAL, 0.9)
_want = sum(max(forward(kept, i)[1]) >= 0.9 for i, _, _ in VAL)
assert _some[0] == _want, f"At 0.9 it should answer {_want}. Yours answers {_some[0]}. Use the largest share, not the share of the true digit: in production you do not know the true digit."
</script>
<div data-hint><code>max(shares) &gt;= limit</code></div>
<div data-hint><code>shares.index(max(shares)) != digit</code></div>
</py-cell>

At a limit of 0.9 it answers 300 of 400, with 3 mistakes instead of 30. A person gets the other 100. You choose the limit from what a mistake and a person's minute cost. Do it on the validation set, and measure it again on new data, because the shares are not promises ([[calibration]]). And they only know what training knew: a moved picture can be read wrongly *and* surely.

### Exercise: find the wrong labels

People who label 600 pictures make mistakes. We gave 28 training pictures a wrong label on purpose. A network trained for a short time has learned the general rule but not yet the exceptions. So a picture with a very high loss is either strange or wrongly labelled. Sort by loss and look at the top.

<py-cell id="d2-labels" title="Exercise · suspects first" uses="digit_lab">
<script type="text/x-python" data-part="setup">
def spoil(examples, share, seed):
    roll, out, places = dice(seed), [], []
    for i, (image, digit, writer) in enumerate(examples):
        if roll() < share:
            digit = (digit + 1 + int(9 * roll())) % 10
            places.append(i)
        out.append((image, digit, writer))
    return out, places

EXAMPLES, _PLANTED = spoil(many(range(1, 31)), 0.03, 4)
</script>
<script type="text/x-python" data-part="starter">
import math

def suspects(net, examples, n):
    """The places of the n examples with the highest loss, the highest first."""
    def loss(i):
        image, digit, _ = examples[i]
        return ____
    return ____

net = train(new_net(16), EXAMPLES, 3)                       # short, on purpose
top = suspects(net, EXAMPLES, 20)
show([EXAMPLES[i][0] for i in top[:6]], [f"label says {EXAMPLES[i][1]}" for i in top[:6]])
print("planted among the 20 suspects:", sum(i in _PLANTED for i in top))
</script>
<script type="text/x-python" data-part="solution">
import math

def suspects(net, examples, n):
    """The places of the n examples with the highest loss, the highest first."""
    def loss(i):
        image, digit, _ = examples[i]
        return -math.log(max(forward(net, image)[1][digit], 1e-12))
    return sorted(range(len(examples)), key=loss, reverse=True)[:n]

net = train(new_net(16), EXAMPLES, 3)                       # short, on purpose
top = suspects(net, EXAMPLES, 20)
show([EXAMPLES[i][0] for i in top[:6]], [f"label says {EXAMPLES[i][1]}" for i in top[:6]])
print("planted among the 20 suspects:", sum(i in _PLANTED for i in top))
</script>
<script type="text/x-python" data-part="check">
_p = [forward(net, x)[1][d] for x, d, _ in EXAMPLES]
_t = suspects(net, EXAMPLES, 5)
assert len(_t) == 5, f"Return n places. You returned {len(_t)} for n = 5."
assert _p[_t[0]] != max(_p), "You put the lowest loss first. The suspects have the highest loss: reverse=True."
assert _p[_t[0]] <= sorted(_p)[4] and _p[_t[4]] <= sorted(_p)[4], "These are not the highest losses. The loss is minus the logarithm of the share of the *labelled* digit."
assert sum(i in _PLANTED for i in top) >= 17, "Too few planted labels among the 20. Use the share of the label that the example carries, not the largest share."
</script>
<div data-hint>The share of the labelled digit is <code>forward(net, image)[1][digit]</code>.</div>
<div data-hint><code>sorted(range(len(examples)), key=loss, reverse=True)[:n]</code></div>
</py-cell>

All 20 suspects are planted ones, and 27 of the 28 are among the top 28. Our wrong labels are easy, because they were random. Real ones are often between similar classes and hide better. In the script, a network trained for 8 rounds with the wrong labels gets 89.0% on the validation set. Without the 28 suspects it gets 92.2%.

A person must look at suspects before you remove them. Some are the rare, correct examples that you need most: writer 41 would be among them.

### Bugs that do not crash

The script plants three bugs and trains for 8 rounds each:

| Bug | Own pictures | Held out |
|---|---|---|
| none | 99.7% | 91.0% |
| The hidden layer is never updated | 60.0% | 60.8% |
| Silent neurons get blame too | 54.3% | 34.8% |
| The pictures come sorted by digit, never shuffled | 32.5% | 24.8% |

None gives an error message. The first is the nastiest: 60% on ten classes looks like a weak model that needs more neurons. Own and held-out scores are equally bad, which is the first row of the table above, "power, or a bug". The slope check of step 1 finds it in a second. In the last one, each run of 60 equal digits makes the network forget the digits before.

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| Starting loss far from ln(classes) | Large starting weights, wrong labels, softmax twice | Print it before training |
| Cannot learn ten examples | A wrong slope, or a rate far too low or high | Compare slopes with nudges |
| Held-out better than training | Easy or leaked held-out set | Look for relatives across the sets |
| Score jumps by ten points between rounds | The rate is too high | Let it fall |
| "Best" network is no better than the last | A reference was kept, not a copy | Is `best is net` true? |
| Good offline, poor live | Pictures are cut or scaled differently live | Save what enters the network, and look at it |

### Harder exercises

1. Move every *live* picture to the middle before reading it: compute the centre of its ink and shift it. How much of the loss in Experiment 2 does that win back, without training again?
2. Draw the learning curve once more with 20 pictures each from 30 writers against 60 pictures each from 10 writers (`many(range(1, 11), 6)`). Same number of pictures. What is worth more?
3. Give the network pictures that are not digits: noise, or a letter you draw. How sure is it? What does that mean for the limit of 0.9?

### Interview questions

**Your classifier has 99% on training data and 90% on validation data. What next?**
It lacks variety, not power. Read the mistakes and group them. Draw a learning curve: if it still climbs, get more varied data, or make some by augmentation. Then regularisation. And check that the validation set has no relatives in training.

**The network does not learn. How do you debug it?**
Starting loss against ln(classes). Overfit a handful of examples. Compare slopes with nudges. Look at what enters the network, with its label. Only then the learning rate and the size.

**How do you decide whether to pay for more labels?**
Train on a quarter, half and all of the data and measure on the same held-out set. If the curve is flat, more of the same will not help. If it climbs, the last doubling tells you roughly what the next one brings at most.

**Why keep a test set if you have a validation set?**
You choose rounds, sizes and limits on the validation set, so its score is a little too good. The test set is for one honest number at the end.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name two checks before the first long training run, with the numbers you expect for ten classes.

<div slot="answer">

The loss before training should be near ln 10 = 2.303. And the network should learn about ten examples by heart, to 100%.

</div>
</recall-q>
<recall-q id="r2">

A split by picture gave 98.3%, new writers gave 83.0%. Why, and how do you split instead?

<div slot="answer">

The test pictures had relatives by the same writer in the training set. Put whole writers into one set. In general, split by whatever will be new in production.

</div>
</recall-q>
<recall-q id="r3">

Which two pieces of evidence said "collect more writers" rather than "add neurons"?

<div slot="answer">

The mistakes gathered at a few writers: 2 of 20 made 11 of 30. And the learning curve was still climbing (82.5, 87.5, 92.8, 96.0%), while the network was already nearly perfect on its own pictures.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-training-recipe,uci-optical-digits,northcutt-label-errors"></res-list>
