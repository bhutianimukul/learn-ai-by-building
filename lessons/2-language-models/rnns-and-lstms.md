---
id: 2-language-models/rnns-and-lstms
title: RNNs and LSTMs, and the problem attention solved
build: A character RNN that reads names letter by letter, a meter that shows its learning signal vanish over distance, and the LSTM cell that keeps it alive.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["neuron", "softmax", "dot-product"]
widget: rnns-and-lstms
sources:
  - Hochreiter and Schmidhuber, Long short-term memory | https://doi.org/10.1162/neco.1997.9.8.1735 | 1997-11-01 (abstract read)
  - Gers et al., Learning to forget | https://doi.org/10.1162/089976600300015015 | 2000-10-01 (abstract read)
  - Jozefowicz et al., An Empirical Exploration of Recurrent Network Architectures | https://proceedings.mlr.press/v37/jozefowicz15.html | 2015 (abstract read)
  - Sutskever et al., Sequence to Sequence Learning with Neural Networks | https://arxiv.org/abs/1409.3215 | 2014-09-10
  - Bahdanau et al., Neural Machine Translation by Jointly Learning to Align and Translate | https://arxiv.org/abs/1409.0473 | 2014-09-01
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017-06-12
  - Karpathy, min-char-rnn.py | https://gist.github.com/karpathy/d4dee566867f8291f086 | opened 2026-12-26
  - PyTorch, LSTM | https://docs.pytorch.org/docs/2.16/generated/torch.nn.LSTM.html | opened 2026-12-26
  - Gu and Dao, Mamba | https://arxiv.org/abs/2312.00752 | 2023-12-01
---

You process a stream of a million events with one small struct: read an event, update the struct, forget the event. A recurrent network reads text the same way. For years that was how machines handled language. In this lesson you build one, and then you measure what is wrong with it: it can hold the past, but it can hardly *learn* what to hold. That failure, and the first repair, explain why today's models look the way they do.

### What runs on this page

- **Plain Python, run by us.** All results in the text were printed by the cells or by the script at the end. Random numbers are seeded.
- **The networks are tiny**: a state of 8 or 12 numbers. The names are made up by a program.
- **One optional NumPy cell** in Go deeper was not run by us, and says so.

## Predict

A network reads symbols one at a time and keeps a state of 8 numbers. At the end it must say what the *first* symbol was. When it is wrong, the correction has to travel back through every step in between, and we measure that one step keeps about 60% of it.

<predict-q id="p-forty" kind="choice">

How much of the correction arrives after 40 steps?

- About a hundredth
- About a millionth
- <span data-correct>About a billionth, or less</span>

<div slot="reveal">

**About a billionth, or less.** 0.6 to the power 40 is about 0.0000000013. In the real network, which you measure below, it is about 0.00000000001. The first symbol did influence the answer. But the network is hardly told so.

</div>
</predict-q>

## Play

The chart starts at the last step, with a correction of size 1, and walks back. The scale is logarithmic: each line is 1,000 times the one below.

1. Look at both lines at a distance of 40. Then raise the **RNN's weights** to 1.5, and to 3.
2. Set the LSTM's **forget bias** to 0, then to 3.

<memory-fade id="fade"></memory-fade>

<flow-player flow="correction-walks-back" input-from="#fade" title="One correction, two ways back"></flow-player>

## The idea

### One state, updated in a loop

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 170" role="img" aria-label="The same cell is applied to a, r, o in turn, and hands a state from step to step.">
  <path class="ink" d="M46 56 h48 v36 h-48 Z M126 56 h48 v36 h-48 Z M206 56 h48 v36 h-48 Z"/>
  <path class="ink hl" d="M10 74 H44 M94 74 H124 M174 74 H204 M254 74 H290"/>
  <path class="ink" d="M70 118 V94 M150 118 V94 M230 118 V94"/>
  <text x="65" y="138" font-size="20">a</text>
  <text x="146" y="138" font-size="20">r</text>
  <text x="225" y="138" font-size="20">o</text>
  <text x="52" y="80" font-size="15">cell</text>
  <text x="132" y="80" font-size="15">cell</text>
  <text x="212" y="80" font-size="15">cell</text>
  <text x="14" y="38" font-size="16">the state is handed on</text>
  <text x="14" y="162" font-size="14.5" class="soft">one cell, the same weights every time</text>
</svg>
</figure>

A [[recurrent network|recurrent-network]] (RNN) has a **state**: a short list of numbers that starts at zero. For each symbol it computes a new state from the symbol and the old state:

> new state = tanh( what this symbol adds + weights × old state + bias )

The weights are the same at every step. So it works for any length, and it needs no fixed window, unlike a table that looks two letters back. To predict the next letter, one more layer turns the state into scores, and [[softmax]] into probabilities.

In code it is a `reduce`: `state = step(state, symbol)`. The comparison with your event struct holds, with one difference. You chose the fields of your struct. Here training must find out what is worth storing.

### Why it cannot learn from far away

Training sends blame back through the loop. At every step the blame is multiplied by the slope of tanh, which is at most 1, and by the weights. You know the pattern from [gradient clipping](#/l/1-neural-networks/gradient-clipping): 50 factors in a row either vanish or explode. There, one number was fed back. Here it is a state, and distance now has a meaning: how far back a letter is.

<predict-q id="p-half" kind="number" answer="0.03" tolerance="0.005">

If each step keeps 0.5 of the blame, how much is left after 5 steps?

<div slot="reveal">

0.5⁵ = **0.031**. So the network hears about recent letters clearly and about distant ones hardly at all. It learns short patterns and never finds the long ones. This is the [[vanishing gradient|vanishing-gradient]] in time.

</div>
</predict-q>

### The repair: add, do not replace

The RNN rewrites its whole state at every step. The [[LSTM|lstm]], from 1997, adds a second list `c`, the **cell state**, and updates it gently:

> c = forget × c + input × new content

`forget` and `input` are [[gates|lstm-gate]]: numbers between 0 and 1, computed at each step from the symbol and the state. If `forget` is 1 and `input` is 0, `c` passes through unchanged. On the way back the blame is multiplied by `forget` only, with no tanh and no weights. A gate near 1 keeps the path open, over many steps.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="RNN: blame times tanh slope times weights per step. LSTM: blame times the forget gate per step.">
  <text x="12" y="32" font-size="19">RNN</text>
  <text x="92" y="32" font-size="18">blame × tanh slope × weights</text>
  <text x="92" y="54" font-size="15" class="soft">40 times: gone</text>
  <text x="12" y="92" font-size="19">LSTM</text>
  <text x="92" y="92" font-size="18">blame × forget gate</text>
  <path class="ink hl" d="M90 100 Q170 105 252 99"/>
  <text x="92" y="120" font-size="15" class="soft">the network decides how near to 1 it is</text>
</svg>
</figure>

## Code along

Loaded for you: `new_net("rnn", 6)` makes an untrained RNN for 6 symbols, with a state of 8 numbers. Its weights are in `net["x"]` (one row per symbol), `net["h"]` (one row per state number) and `net["b"]`. `dot(a, b)` is the [dot product](#/l/1-neural-networks/vectors-and-dot-products).

### Step 1: one step of an RNN

<py-cell id="s1-step" title="Step 1 · read a symbol, update the state" uses="memory_lab">
<script type="text/x-python" data-part="starter">
def rnn(net, symbol, h):
    """h: the old state. Returns the new state, of the same length."""
    return [math.tanh(____) for a, b, w in zip(net["x"][symbol], net["b"], net["h"])]

net = new_net("rnn", 6)
for sequence in ([0, 3, 4], [4, 3, 0]):
    h = [0.0] * 8
    for symbol in sequence:
        h = rnn(net, symbol, h)
    print(sequence, "->", [round(v, 2) for v in h[:4]], "...")
</script>
<script type="text/x-python" data-part="solution">
def rnn(net, symbol, h):
    """h: the old state. Returns the new state, of the same length."""
    return [math.tanh(a + b + dot(w, h)) for a, b, w in zip(net["x"][symbol], net["b"], net["h"])]

net = new_net("rnn", 6)
for sequence in ([0, 3, 4], [4, 3, 0]):
    h = [0.0] * 8
    for symbol in sequence:
        h = rnn(net, symbol, h)
    print(sequence, "->", [round(v, 2) for v in h[:4]], "...")
</script>
<script type="text/x-python" data-part="check">
_n = new_net("rnn", 6, seed=4)
_n["b"] = [0.1 * (k + 1) for k in range(8)]
_h = [0.5, -0.5, 0.2, 0.0, 0.1, 0.9, -0.3, 0.4]
_got, _want = rnn(_n, 2, _h), rnn_step(_n, 2, _h)
assert _got != rnn(_n, 2, [0.0] * 8), "The new state does not depend on the old one, so the network has no memory. Add dot(w, h)."
assert all(-1 <= v <= 1 for v in _got), "State numbers must lie between -1 and 1. The sum goes inside math.tanh."
assert all(abs(a - b) < 1e-9 for a, b in zip(_got, _want)), f"The first number should be {_want[0]:.4f}, yours is {_got[0]:.4f}. Add three things: a from the symbol, the bias b, and dot(w, h)."
</script>
<div data-hint>Three terms: what the symbol adds (<code>a</code>), the bias (<code>b</code>), and the weights times the old state.</div>
<div data-hint><code>a + b + dot(w, h)</code></div>
</py-cell>

Same symbols, other order, other state. A count of symbols could not tell the two apart.

### Step 2: walk the blame back

`fading` starts with blame 1 on one number of the last state, walks back with your function, and does so for each of the 8 numbers. It prints the typical size: square, average, take the root. The networks are untrained: this is what training has to start from.

<py-cell id="s2-back" title="Step 2 · how much arrives, by distance" uses="memory_lab" needs="s1-step">
<script type="text/x-python" data-part="starter">
def one_step_back(net, h, blame):
    """h: the state after this step. blame: one slope per number of h. Returns the blame for the state before."""
    n = len(h)
    dz = [____ for d, v in zip(blame, h)]                     # back through tanh: its slope is 1 - v * v
    return [sum(dz[j] * net["h"][j][k] for j in range(n)) for k in range(n)]    # back through the weights

def fading(net, symbols, distances):
    states = [[0.0] * 8]
    for s in symbols:
        states.append(rnn(net, s, states[-1]))
    total = [0.0] * (len(symbols) + 1)
    for j in range(8):
        blame = [1.0 if k == j else 0.0 for k in range(8)]
        for back in range(len(symbols) + 1):
            total[back] += sum(d * d for d in blame) / 8
            if back < len(symbols):
                blame = one_step_back(net, states[-1 - back], blame)
    return [math.sqrt(total[d]) for d in distances]

symbols = recall_task(draws(3), 40)[0]                        # 41 random symbols
distances = (1, 5, 10, 20, 40)
print("steps back    ", *[f"{d:>8}" for d in distances])
for size in (0.5, 1, 1.5, 3):
    print(f"weight size {size:3}", *[f"{v:8.2g}" for v in fading(new_net("rnn", 6, scale=size), symbols, distances)])
</script>
<script type="text/x-python" data-part="solution">
def one_step_back(net, h, blame):
    """h: the state after this step. blame: one slope per number of h. Returns the blame for the state before."""
    n = len(h)
    dz = [d * (1 - v * v) for d, v in zip(blame, h)]          # back through tanh: its slope is 1 - v * v
    return [sum(dz[j] * net["h"][j][k] for j in range(n)) for k in range(n)]    # back through the weights

def fading(net, symbols, distances):
    states = [[0.0] * 8]
    for s in symbols:
        states.append(rnn(net, s, states[-1]))
    total = [0.0] * (len(symbols) + 1)
    for j in range(8):
        blame = [1.0 if k == j else 0.0 for k in range(8)]
        for back in range(len(symbols) + 1):
            total[back] += sum(d * d for d in blame) / 8
            if back < len(symbols):
                blame = one_step_back(net, states[-1 - back], blame)
    return [math.sqrt(total[d]) for d in distances]

symbols = recall_task(draws(3), 40)[0]                        # 41 random symbols
distances = (1, 5, 10, 20, 40)
print("steps back    ", *[f"{d:>8}" for d in distances])
for size in (0.5, 1, 1.5, 3):
    print(f"weight size {size:3}", *[f"{v:8.2g}" for v in fading(new_net("rnn", 6, scale=size), symbols, distances)])
</script>
<script type="text/x-python" data-part="check">
_n = new_net("rnn", 6, seed=4)
_log = read(_n, [1, 2, 3])
_b = [0.3, -0.2, 0.5, 0.0, 0.1, 0.0, -0.4, 0.2]
_, _want, _ = step_back(_n, _log, 3, _b)
_got = one_step_back(_n, _log[3]["h"], _b)
_plain = [sum(_b[j] * _n["h"][j][k] for j in range(8)) for k in range(8)]
assert not all(abs(a - b) < 1e-9 for a, b in zip(_got, _plain)), "You skipped tanh. The blame must be multiplied by the slope, 1 - v * v."
assert all(abs(a - b) < 1e-9 for a, b in zip(_got, _want)), f"The first number should be {_want[0]:.5f}, yours is {_got[0]:.5f}. Multiply each blame d by 1 - v * v, where v is the state number."
</script>
<div data-hint>The state <code>v</code> is already tanh of the score, so its slope is <code>1 - v * v</code>.</div>
<div data-hint><code>d * (1 - v * v)</code></div>
</py-cell>

| Weight size | 1 step back | 5 | 10 | 20 | 40 |
|---|---|---|---|---|---|
| 0.5 | 0.34 | 0.0022 | 0.0000032 | ≈ 0 | ≈ 0 |
| 1 (the usual start) | 0.60 | 0.068 | 0.0037 | 0.0000024 | ≈ 0 |
| 1.5 | 0.88 | 0.42 | 0.10 | 0.0028 | 0.0000077 |
| 3 | 1.4 | 1.0 | 5.5 | 59 | 3,000 |

No row stays near 1. Between vanishing and exploding there is a narrow edge, and training would have to stay on it.

### Step 3: an LSTM step

<py-cell id="s3-lstm" title="Step 3 · the cell state" uses="memory_lab" needs="s1-step,s2-back">
<script type="text/x-python" data-part="starter">
def lstm(net, symbol, h, c):
    n = net["n"]
    z = step_scores(net, symbol, h)                 # 4 scores per state number, from symbol, bias and h
    forget = [sigmoid(v) for v in z[:n]]            # sigmoid: between 0 and 1
    enter  = [sigmoid(v) for v in z[n:2 * n]]       # the input gate
    new    = [math.tanh(v) for v in z[2 * n:3 * n]]
    show   = [sigmoid(v) for v in z[3 * n:]]        # the output gate
    c = [____ for f, old, i, g in zip(forget, c, enter, new)]
    h = [o * math.tanh(v) for o, v in zip(show, c)]
    return h, c

print("steps back           ", *[f"{d:>7}" for d in distances])
print("RNN                  ", *[f"{v:7.2g}" for v in fading(new_net("rnn", 6), symbols, distances)])
for bias in (0, 1, 3):
    left = fade(new_net("lstm", 6, forget=bias), symbols)       # the same walk, for the cell state
    print(f"LSTM, forget bias {bias}  ", *[f"{left[d]:7.2g}" for d in distances])
</script>
<script type="text/x-python" data-part="solution">
def lstm(net, symbol, h, c):
    n = net["n"]
    z = step_scores(net, symbol, h)                 # 4 scores per state number, from symbol, bias and h
    forget = [sigmoid(v) for v in z[:n]]            # sigmoid: between 0 and 1
    enter  = [sigmoid(v) for v in z[n:2 * n]]       # the input gate
    new    = [math.tanh(v) for v in z[2 * n:3 * n]]
    show   = [sigmoid(v) for v in z[3 * n:]]        # the output gate
    c = [f * old + i * g for f, old, i, g in zip(forget, c, enter, new)]
    h = [o * math.tanh(v) for o, v in zip(show, c)]
    return h, c

print("steps back           ", *[f"{d:>7}" for d in distances])
print("RNN                  ", *[f"{v:7.2g}" for v in fading(new_net("rnn", 6), symbols, distances)])
for bias in (0, 1, 3):
    left = fade(new_net("lstm", 6, forget=bias), symbols)       # the same walk, for the cell state
    print(f"LSTM, forget bias {bias}  ", *[f"{left[d]:7.2g}" for d in distances])
</script>
<script type="text/x-python" data-part="check">
_n = new_net("lstm", 6, seed=4)
_h, _c = [0.1] * 8, [2.0, -1.0, 0.5, 0.0, 1.5, -0.5, 0.3, -2.0]
_got, _want = lstm(_n, 2, _h, _c)[1], lstm_step(_n, 2, _h, _c)[1]
_f, _i, _g, _ = lstm_step(_n, 2, _h, _c)[2]
assert not all(abs(a - f * o) < 1e-9 for a, f, o in zip(_got, _f, _c)), "The old content is kept, but nothing new comes in. Add i * g."
assert not all(abs(a - i * g) < 1e-9 for a, i, g in zip(_got, _i, _g)), "This replaces the old content, as the RNN does. Keep f * old and add to it."
assert all(abs(a - b) < 1e-9 for a, b in zip(_got, _want)), f"The first cell number should be {_want[0]:.4f}, yours is {_got[0]:.4f}. It is f * old + i * g."
</script>
<div data-hint>Keep a part of the old content, and add a part of the new content.</div>
<div data-hint><code>f * old + i * g</code></div>
</py-cell>

At 40 steps back the RNN has 0.0000000000096 left. The LSTM has 0.00000026 with a forget bias of 0, 0.007 with 1, and 6.8 with 3. The [[bias|forget-bias]] is only the starting value: 3 means that the gate starts at sigmoid(3) = 0.95, almost open. The 6.8 is above 1, because blame also takes side roads through `h`. An LSTM can still explode, so its training is usually clipped.

### Step 4: a network that writes names

Now train the RNN to predict the next letter, on 800 made-up names. All vowels of a name are bright (e, i), or all are dark (a, o, u). A table of which letter follows which (a [bigram model](#/l/2-language-models/bigram-model), a coming lesson) sees one letter back and cannot learn that. It broke the rule in 39% of 500 names, and its loss on held-out names is 2.01.

<py-cell id="s4-names" title="Step 4 · one pass over 800 names" uses="names_lab,memory_lab" needs="s1-step,s2-back,s3-lstm">
<script type="text/x-python" data-part="starter">
def example(name):
    """The letters to read, and for each one the letter to predict. '.' starts and ends a name."""
    ids = [SYMBOLS.index(c) for c in "." + name + "."]
    return ids[:-1], ____

print("aro:", example("aro"))
train_set, held_set = [example(n) for n in TRAIN], [example(n) for n in HELD]
net = new_net("rnn", len(SYMBOLS), 12)              # a state of 12 numbers
learn = learner(net, rate=0.03)
for k in range(0, 800, 8):
    learn(train_set[k:k + 8])                       # 8 names, one step
print("loss on held-out names", round(test_loss(net, held_set), 2))

r = draws(5)
made = [write(net, SYMBOLS, r) for _ in range(500)]
print("it writes:", *made[:8])
print("breaks the vowel rule:", f"{sum(map(mixed, made)) / 500:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def example(name):
    """The letters to read, and for each one the letter to predict. '.' starts and ends a name."""
    ids = [SYMBOLS.index(c) for c in "." + name + "."]
    return ids[:-1], ids[1:]

print("aro:", example("aro"))
train_set, held_set = [example(n) for n in TRAIN], [example(n) for n in HELD]
net = new_net("rnn", len(SYMBOLS), 12)              # a state of 12 numbers
learn = learner(net, rate=0.03)
for k in range(0, 800, 8):
    learn(train_set[k:k + 8])                       # 8 names, one step
print("loss on held-out names", round(test_loss(net, held_set), 2))

r = draws(5)
made = [write(net, SYMBOLS, r) for _ in range(500)]
print("it writes:", *made[:8])
print("breaks the vowel rule:", f"{sum(map(mixed, made)) / 500:.0%}")
</script>
<script type="text/x-python" data-part="check">
_s, _a = example("aro")
assert len(_s) == len(_a), f"Each of the {len(_s)} letters read needs one answer. You gave {len(_a)}."
assert _a != _s, "The answers are the letters themselves, so the network learns to repeat what it just read. Shift by one: ids[1:]."
assert _a == _s[1:] + [0], "The answer to each letter is the one after it, and the last answer is the end mark, number 0. That is ids[1:]."
</script>
<div data-hint>The answer to the first dot is the first letter of the name.</div>
<div data-hint><code>ids[1:]</code></div>
</py-cell>

One pass gives a loss of 1.79 and breaks the rule in 9% of the names. After four passes (in the script) it is 1.70 and 4%. The state carries "bright or dark" from vowel to vowel. Nobody told it to.

## Break it

<break-it id="b1">

**Experiment 1: more distance.** The memory test: the first symbol is 0 or 1, then random other symbols follow, and at the end the network must say which one came first. Guessing gets about half. We train an RNN and an LSTM on 800 fresh examples each.

<predict-q id="b1-p" kind="choice">

With 3 symbols in between, the RNN gets 100%. What does it get with 8 in between?

- 100%: it is one bit, and the state has 8 numbers
- About 80%
- <span data-correct>About 50%: guessing</span>

<div slot="reveal">

52%. There is room for the bit: the same kind of RNN solves it with 3 in between. What is missing is the signal that says "store it". A bigger state was not tried here, and it would not change the rule: the blame is still multiplied at every step. What helps is an LSTM, or a shorter path (Experiment 2).

</div>
</predict-q>

<py-cell id="b1-gap" title="Which symbol came first?" uses="memory_lab">
<script type="text/x-python" data-part="starter">
for gap in (3, 8):
    print(f"{gap} symbols in between: RNN {recall_test('rnn', gap):.0%}, LSTM {recall_test('lstm', gap, forget=3):.0%}")
</script>
</py-cell>

<div slot="why">

Before training, the RNN's blame is down to 0.068 after five steps and 0.0037 after ten. What arrives from 8 steps back is small, and the random symbols on the way are louder.

One run is an anecdote, so the script makes five runs per setting, and counts the solved ones:

| Symbols in between | RNN | LSTM, forget bias 1 | LSTM, forget bias 3 |
|---|---|---|---|
| 3 | 5 of 5 | 5 of 5 | 5 of 5 |
| 8 | 2 of 5 | 3 of 5 | 4 of 5 |
| 15 | 1 of 5 | 2 of 5 | 3 of 5 |

The LSTM is better, not immune. Five runs are few: read the direction, not the digits.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: read it backwards.** The RNN fails with 15 symbols in between. Now give the *same* untouched RNN the same sequences in reverse order.

<predict-q id="b2-p" kind="choice">

What happens?

- Nothing: it is the same information
- <span data-correct>It gets 100%</span>
- It gets a bit better

<div slot="reveal">

100%. Reversed, the symbol that matters is read last, so the blame has to travel only one step.

</div>
</predict-q>

<py-cell id="b2-reverse" title="Same data, other end first" uses="memory_lab">
<script type="text/x-python" data-part="starter">
print("in order:", recall_test("rnn", 15))
print("reversed:", recall_test("rnn", 15, reverse=True))
</script>
</py-cell>

<div slot="why">

The information did not change, only its distance from the answer. This was a real trick. The 2014 translation system of Sutskever and others fed the source sentence in reverse, "because doing so introduced many short term dependencies". It helped, but it only moves the problem: now the other end is far away. What you want is a network in which *every* position is close. That is what attention gives you.

</div>
</break-it>

## In real models

- **LSTMs were once the standard for text.** The transformer paper of 2017 still calls recurrent networks, LSTMs among them, "firmly established as state of the art". The 2014 translation system used four layers with 1,000 cells each. One LSTM read the sentence into one fixed list of numbers, and a second wrote the translation from it.
- **That list became the bottleneck.** Bahdanau and others called the "fixed-length vector" just that in the same year. Their repair was to keep *all* states and let the writer look back at the ones it needs: attention. Without it, translation quality fell sharply as sentences grew longer. With it, the model trained on sentences of up to 50 words did not fall even at 50 words or more.
- **Then the loop itself went.** The 2017 transformer paper kept attention and dropped the recurrence. Its reason was speed: the "inherently sequential nature precludes parallelization". Step 500 of an RNN must wait for step 499. A GPU wants to do both at once.
- **The idea is alive.** [State space models](#/l/4-architectures/state-space-layers) such as Mamba are recurrent. They read a stream at a constant cost per token, and are built so that training can run in parallel.
- **Where you may still meet one**: small models on streams, for example sensors, where a fixed state and a constant cost per event matter more than long memory.

## Go deeper

### The factor per step

For one state number, `h = tanh(z)` with `z = w × old h + …`. So the slope of the new `h` for the old one is `(1 − h²) × w`. For a whole state the `w` is a table, and the slopes over `k` steps are a product of `k` tables, each squeezed by its tanh slopes.

- If the table stretches no direction by more than 1, the product shrinks at every step, because the tanh slope is at most 1. Vanishing is then certain.
- If it stretches some direction by more than 1, the product may grow. Whether it does depends on how flat the tanh is where the state happens to be.

That is why the row with weight size 3 first fell to 1.0 at five steps and then rose to 3,000. [Clipping](#/l/1-neural-networks/gradient-clipping) handles the exploding side. It cannot lift a slope that is close to 0. For the vanishing side you must change the network.

### How long does a gate remember?

On the straight path through `c`, the blame is multiplied by the forget gate at every step. A gate of `f` leaves `f` to the power `k` after `k` steps. For which `k` is only 1% left? Solve `f^k = 0.01` with [logarithms](#/l/1-neural-networks/logarithms-and-exponents).

<py-cell id="d1-life" title="Harder · the memory span of a forget bias" uses="memory_lab">
<script type="text/x-python" data-part="starter">
def span(bias, left=0.01):
    """Steps until only `left` of the blame remains on the straight path. The gate is sigmoid(bias)."""
    return ____

for bias in (0, 1, 3):
    print(f"bias {bias}: gate {sigmoid(bias):.3f}, 1% left after {span(bias):.0f} steps")
</script>
<script type="text/x-python" data-part="solution">
def span(bias, left=0.01):
    """Steps until only `left` of the blame remains on the straight path. The gate is sigmoid(bias)."""
    return math.log(left) / math.log(sigmoid(bias))

for bias in (0, 1, 3):
    print(f"bias {bias}: gate {sigmoid(bias):.3f}, 1% left after {span(bias):.0f} steps")
</script>
<script type="text/x-python" data-part="check">
assert span(1) > 0, "A negative number of steps. Both logarithms are negative, so their quotient is positive: log(left) / log(gate)."
assert abs(span(0) - 0.1505) > 0.001, "Upside down. It is log(left) divided by log(gate)."
assert abs(span(0) - 6.644) < 0.01, f"A gate of 0.5 leaves 1% after 6.6 steps (0.5 to the power 6.6). Yours says {span(0):.2f}. Use the gate, sigmoid(bias), not the bias."
assert abs(span(1, 0.1) - 7.35) < 0.01, "left is a parameter: with left=0.1 and bias 1 the answer is 7.4."
</script>
<div data-hint>Take the logarithm of both sides: <code>k × log(f) = log(left)</code>.</div>
<div data-hint><code>math.log(left) / math.log(sigmoid(bias))</code></div>
</py-cell>

7, 15 and 95 steps. That is why the starting bias of the forget gate matters so much. A large 2015 comparison found that "adding a bias of 1 to the LSTM's forget gate closes the gap" to a rival cell with gates, the GRU. If you start an LSTM on long sequences, set it, and check what your library does by default.

### What each gate is for

| Part | Formula | Without it |
|---|---|---|
| Forget gate | sigmoid(symbol, state) | the cell can only add up, and never resets |
| Input gate | sigmoid(symbol, state) | every symbol writes, important or not |
| New content | tanh(symbol, state) | nothing to write |
| Output gate | sigmoid(symbol, state) | all stored content is always visible |

The first LSTM of 1997 had no forget gate. Its authors reported bridging gaps of more than 1,000 steps on artificial tasks. In 2000 Gers and others showed that on a stream without marked ends "the state may grow indefinitely", and added the gate. If you have run a service with a cache and no eviction, you know the feeling.

The price: an LSTM has four sets of weights, so about four times the numbers and the work of an RNN with the same state.

### Cutting the sequence

A text of a million letters cannot be unrolled in one piece: you would have to keep every state in memory for the way back. So you cut it into windows, for example 25 letters in Karpathy's well-known short program. The *state* is handed from window to window. The *blame* stops at the window's edge. This is [[truncated backpropagation|truncated-bptt]].

<py-cell id="d2-windows" title="Harder · what a window can learn from" uses="memory_lab">
<script type="text/x-python" data-part="starter">
def windows(symbols, answers, size):
    """Cut a long example into pieces of `size` steps. The last one may be shorter."""
    return [____ for i in range(0, len(symbols), size)]

symbols, answers = recall_task(draws(3), 12)          # 13 symbols, one answer at the very end
print("symbols", symbols, " the answer is the first one:", answers[-1])
net = new_net("rnn", 6)
for size in (13, 8):
    piece, wanted = windows(symbols, answers, size)[-1]
    slope = slopes(net, piece, wanted)[1]["x"].get(symbols[0])       # for the first symbol's own weights
    print(f"windows of {size:2}: the last one holds {piece}; slope for the first symbol:",
          "none at all" if slope is None else f"{math.sqrt(dot(slope, slope)):.1g}")
</script>
<script type="text/x-python" data-part="solution">
def windows(symbols, answers, size):
    """Cut a long example into pieces of `size` steps. The last one may be shorter."""
    return [(symbols[i:i + size], answers[i:i + size]) for i in range(0, len(symbols), size)]

symbols, answers = recall_task(draws(3), 12)          # 13 symbols, one answer at the very end
print("symbols", symbols, " the answer is the first one:", answers[-1])
net = new_net("rnn", 6)
for size in (13, 8):
    piece, wanted = windows(symbols, answers, size)[-1]
    slope = slopes(net, piece, wanted)[1]["x"].get(symbols[0])       # for the first symbol's own weights
    print(f"windows of {size:2}: the last one holds {piece}; slope for the first symbol:",
          "none at all" if slope is None else f"{math.sqrt(dot(slope, slope)):.1g}")
</script>
<script type="text/x-python" data-part="check">
_w = windows([1, 2, 3, 4, 5], [2, 3, 4, 5, None], 2)
assert len(_w) == 3, f"5 steps in windows of 2 make 3 windows. You made {len(_w)}."
assert all(len(p) == 2 for p in _w), "Each window is a pair: its symbols and its answers."
assert [len(s) for s, _ in _w] == [2, 2, 1], f"The windows should hold 2, 2 and 1 symbols. Yours hold {[len(s) for s, _ in _w]}. Slice from i to i + size."
assert _w[1] == ([3, 4], [4, 5]), f"The second window should be ([3, 4], [4, 5]). Yours is {_w[1]}. Cut the answers at the same places as the symbols."
</script>
<div data-hint>Cut both lists at the same places: from <code>i</code> to <code>i + size</code>.</div>
<div data-hint>A pair: <code>(symbols[i:i + size], answers[i:i + size])</code></div>
</py-cell>

With the whole sequence, the slope for the first symbol is 0.0001: tiny, but there. With windows of 8 it does not exist. No learning rate and no number of steps can make up for that. In a real job, ask what the longest dependency is that you care about, and compare it with the window. A longer window is needed but may not be enough: across those steps the blame still fades, so you may also need a cell that carries it that far, such as the LSTM.

### The same step in NumPy

Real code handles a whole batch per step. The loop over *time* stays, and that is the point the transformer attacks. We did not run this cell: NumPy is available on this page, but not on the machine where the lesson was written. Its check compares it with the plain version.

<py-cell id="d3-numpy" title="Optional · a batch at a time" uses="memory_lab" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

net = new_net("rnn", 6)
X, W, b = np.array(net["x"]), np.array(net["h"]), np.array(net["b"])

def batch_step(symbols, H):
    """symbols: one number per row of the batch. H: the old states, shape (rows, 8)."""
    return np.tanh(X[symbols] + ____ + b)

H = np.zeros((3, 8))
for column in np.array([[0, 3, 4], [4, 3, 0], [1, 2, 2]]).T:      # one step in time, three sequences at once
    H = batch_step(column, H)
print(H.shape, H[:, :3].round(2))
</script>
<script type="text/x-python" data-part="solution">
import numpy as np

net = new_net("rnn", 6)
X, W, b = np.array(net["x"]), np.array(net["h"]), np.array(net["b"])

def batch_step(symbols, H):
    """symbols: one number per row of the batch. H: the old states, shape (rows, 8)."""
    return np.tanh(X[symbols] + H @ W.T + b)

H = np.zeros((3, 8))
for column in np.array([[0, 3, 4], [4, 3, 0], [1, 2, 2]]).T:      # one step in time, three sequences at once
    H = batch_step(column, H)
print(H.shape, H[:, :3].round(2))
</script>
<script type="text/x-python" data-part="check">
assert H.shape == (3, 8), f"Three states of 8 numbers should come out. Yours has shape {H.shape}."
for _row, _s in zip(H, ([0, 3, 4], [4, 3, 0], [1, 2, 2])):
    assert np.allclose(_row, read(net, _s)[-1]["h"]), f"The state after {_s} differs from the plain version. A row of W holds the weights of one NEW state number, so you need H @ W.T, not H @ W."
</script>
<div data-hint>Each new number is a dot product of one row of W with one state.</div>
<div data-hint><code>H @ W.T</code></div>
</py-cell>

### Three problems, and what attention does with them

| | RNN or LSTM | Attention |
|---|---|---|
| Path of the blame from the answer to a word `k` steps back | through `k` steps | one step |
| What is kept of the past | one state of fixed size | every earlier position |
| Training on a sequence of length `n` | `n` steps, one after the other | all positions at once |
| Work per new token when writing | constant | grows with the length |
| Memory when writing | constant | grows with the length |

The last two rows are the price, and you pay it on every request to a long-context model. State space models try to get both. How attention finds the right earlier positions is the subject of a coming lesson, [attention](#/l/3-transformer/attention-the-idea).

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Good in training, poor when writing | State not carried from letter to letter | Write a name twice, with and without carrying the state |
| Output depends on the previous request | State not reset between sequences: a leak between users | Send the same input twice in a row |
| Loss close to 0 after a few steps | Answers not shifted: it predicts what it just read | Print one example with its answers |
| Never learns anything beyond a few steps | Vanishing, or a window that is too short | The memory test, with growing gaps |
| Memory grows with every batch until the process dies | The state still carries the history of all earlier batches | Cut it from the history at each window (`detach()` in PyTorch) |
| Sudden `nan` | Exploding over time | Log the gradient's norm, and clip |

### Harder exercises

1. In the memory test, ask for the answer after *every* symbol, not only at the end. The blame then has short paths too. Does the RNN solve 15?
2. Train the names with an LSTM of the same state size, and with one that has the same number of weights. Which comparison is fair?
3. Make the memory test need two bits: the first *two* symbols. Where does each cell fail?

### Interview questions

**Why do plain RNNs forget?**
Not for lack of room. The blame from a late error is multiplied at every step by the tanh slope and the weights. In our test it fell from 1 to 0.0037 over ten steps. So training never learns what to store early.

**What does the LSTM change?**
A cell state that is updated by adding: `c = forget × c + input × new`. On that path the blame is multiplied by the forget gate only. A gate near 1 keeps it alive. It is helped by starting the forget bias at 1 or more, and it still needs clipping.

**Why did transformers replace LSTMs?**
Two reasons. Training runs over all positions in parallel, where a recurrence must go step by step. And every position can look at every earlier one directly, not through a fixed-size state. The cost is work and memory that grow with the length.

**When would you still pick a recurrent model?**
For an endless stream with a tight, constant budget per event, or on a small device. Test it with your real distances first.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why does a plain RNN fail to learn from a symbol 40 steps back, although that symbol did influence the state?

<div slot="answer">

The blame is multiplied by the tanh slope and the weights at each step. About 0.6 per step leaves only about a billionth after 40, and in the measured network even less. The signal "store this" does not arrive.

</div>
</recall-q>
<recall-q id="r2">

Write the update of the LSTM's cell state, and say what the blame is multiplied by on that path.

<div slot="answer">

c = forget × c + input × new content. The blame is multiplied by the forget gate only, which can stay near 1.

</div>
</recall-q>
<recall-q id="r3">

Name the three problems of recurrent models that attention addresses, and its price.

<div slot="answer">

Long paths for the blame, a state of fixed size as a bottleneck, and step-by-step training that cannot run in parallel. The price: work and memory per new token grow with the length.

</div>
</recall-q>
</recall-set>

Next: [Project: a name generator with your tokenizer](#/l/2-language-models/project-name-generator), where the pieces of this module come together.

## Resources

<res-list ids="karpathy-min-char-rnn,olah-understanding-lstms,karpathy-rnn-effectiveness,bahdanau-attention-2014,sutskever-seq2seq-2014,vaswani-attention-2017"></res-list>
