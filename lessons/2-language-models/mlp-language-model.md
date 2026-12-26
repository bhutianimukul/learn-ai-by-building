---
id: 2-language-models/mlp-language-model
title: An MLP language model
build: A small network that reads the last three letters through an embedding table and a hidden layer, and beats every count table on names it has never seen.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["embedding", "softmax", "neuron", "training-vs-inference"]
widget: mlp-language-model
sources:
  - Bengio, Ducharme, Vincent and Jauvin, A Neural Probabilistic Language Model | https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf | 2003-02
  - Karpathy, makemore part 2 notebook (MLP) | https://github.com/karpathy/nn-zero-to-hero/blob/master/lectures/makemore/makemore_part2_mlp.ipynb | opened 2026-12-26
  - Karpathy, makemore README | https://github.com/karpathy/makemore | opened 2026-12-26
---

The [bigram lesson](#/l/2-language-models/bigram-model) ended in a trap. A count table that looks one letter back misses a simple rule. A table that looks three letters back sees the rule, and has too few examples for each row. Here you build the way out: a network that turns letters into numbers it can compare, so that one example teaches it about many contexts at once.

### What runs on this page

Everything is computed in your browser, in plain Python. The data is the same as in the bigram lesson: 1,000 made-up names from a small program, 800 to learn from and 200 held out. The network has 560 numbers. No language model is downloaded.

## Predict

<predict-q id="p-mos" kind="choice">

The 800 training names contain `nos`, `dos`, `mas` and `mus`. They never contain `mos`. A count table that looks three letters back has no row for `mos`, so it gives all 20 symbols the same 5%. A small network reads the same 800 names once. What does it say comes after `mos`?

- The same 5% for everything, because it has never seen `mos` either
- <span data-correct>The end of the name, with about 65%</span>
- A vowel, because vowels are the most common letters

<div slot="reveal">

**The end, with 65%.** After `nos`, `dos`, `mas` and `mus` the name always ended. The network was never told that `mos` is like them. It worked with numbers for `m`, `o` and `s`, and those numbers had been trained in other names.

A table that looks only two letters back would manage too, because it has seen `os`. But it has to forget the `m` for that. The network forgets nothing.

</div>
</predict-q>

## Play

The network starts with 560 random numbers. You decide how often it reads the 800 names. It trains here, while you wait.

1. Look at the untrained network first. What does it say after `mos`?
2. Press **1 pass**. Is it already better than the best count tables?
3. Press **20 passes**, then type `ill` and `fen`. Which of the two did the names hold more often? (After `ll` there is always a vowel.)
4. Write names after each stage and count the ones marked **mixed vowels**. No name in the list mixes `e i` with `a o u`.

<net-writer id="net"></net-writer>

The player sends the three letters from the box above through the network.

<flow-player flow="three-letters-through-a-net" input-from="#net" title="Three letters through the network"></flow-player>

## The idea

### Why a long table fails

Look one letter back and there can be 20 rows. Two letters: 400. Three: 8,000, each with 20 cells. Our 5,663 examples fill 677 of those rows, most of them thinly.

The real problem is not the size. It is that the rows are strangers. What the table learns in row `nos` never reaches row `mos`. This is the [[curse of dimensionality|curse-of-dimensionality]]: with every letter you look back, the number of possible contexts multiplies, and the examples do not.

### Three moves

In 2003 Bengio and three colleagues described a model that lets contexts share. Ours has the same three moves.

1. **Look up.** Each symbol has a row of 3 numbers in an [[embedding table|embedding-table]]. Take the rows of the last three symbols.
2. **Join and mix.** Lay the three rows side by side: 9 numbers. Send them through a [[hidden layer|hidden-layer]] of 16 neurons with [[tanh]], a bend that squeezes any number into the range from −1 to 1.
3. **Score.** Each of the 20 symbols gets a score from those 16 numbers, and [[softmax]] turns the scores into probabilities.

<figure class="hand-note">
<svg viewBox="0 0 460 212" role="img" aria-label="The letters m, o, s each fetch a row of 3 numbers from the same table. The rows are joined into 9 numbers, go through 16 neurons with tanh, and come out as 20 probabilities. Slopes run back the same way into the table.">
  <text x="16" y="40" font-size="20">m</text><text x="16" y="82" font-size="20">o</text><text x="16" y="124" font-size="20">s</text>
  <path class="ink" d="M38 34 L64 34 M38 76 L64 76 M38 118 L64 118"/>
  <path class="ink hl" d="M70 20 L126 20 L126 130 L70 130 Z M70 56 L126 56 M70 93 L126 93"/>
  <text x="78" y="44" font-size="15">3 nrs</text><text x="78" y="80" font-size="15">3 nrs</text><text x="78" y="118" font-size="15">3 nrs</text>
  <path class="ink" d="M134 76 L164 76 M156 69 L166 76 L156 83"/>
  <text x="174" y="68" font-size="18">9 numbers</text><text x="174" y="92" font-size="18">→ 16, tanh</text>
  <path class="ink" d="M272 76 L302 76 M294 69 L304 76 L294 83"/>
  <text x="312" y="68" font-size="18">20 scores</text><text x="312" y="92" font-size="18">softmax</text>
  <path class="ink" d="M356 104 Q340 160 220 160 Q120 160 100 142 M92 152 L99 140 L111 147"/>
  <text x="150" y="186" font-size="17" class="soft">slopes run back, into the table too</text>
</svg>
</figure>

<catch-up id="embedding">

In this lesson: a row of numbers stored for one letter. Nobody fills it in. It starts random and is trained with the rest.

</catch-up>

<predict-q id="p-count" kind="number" answer="60" accept="60">

The embedding table has a row of 3 numbers for each of the 20 symbols. How many numbers is that?

<div slot="reveal">

**60.** The hidden layer has 16 × (9 + 1) = 160: nine weights and a [[bias]] for each neuron. The output has 20 × (16 + 1) = 340. Together **560**. The three-letter table has room for 160,000.

</div>
</predict-q>

### Why this shares

All three places read the **same** table. When an example with `o` moves the row of `o`, every context with an `o` in it changes a little.

And similar rows give similar answers. If training moves the row of `m` close to the row of `d`, then `mos` and `dos` are nearly the same nine numbers, and what was learned after `dos` holds after `mos`. The paper's own example is with words: having seen "The cat is walking in the bedroom" should help with "A dog was running in a room".

[Embeddings from scratch](#/l/2-language-models/embeddings-from-scratch) trained such rows with an invented task. Here they are trained by the model's real job, predicting the next symbol.

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `TRAIN`, `HELD`, `SYMBOLS` and `dice(seed)` from the bigram lesson, `ID` (each symbol's number, `"."` is 0), `new_net()`, `dot(a, b)` and `softmax(scores)`.

### Step 1: examples with three letters

<py-cell id="s1-examples" title="Step 1 · three in, one out" uses="names_lab,name_net">
<script type="text/x-python" data-part="starter">
def examples(names, back=3):
    out = []
    for name in names:
        ids = [0] * back + [ID[s] for s in name] + [0]     # 0 is the dot: start and end
        for i in range(back, len(ids)):
            out.append((____, ids[i]))                     # the ids just before place i, and the id at i
    return out

for context, answer in examples(["nila"]):
    print("".join(SYMBOLS[i] for i in context), "->", SYMBOLS[answer], "  ", context, answer)

data, held = examples(TRAIN), examples(HELD)
known = {tuple(context) for context, _ in data}
new = [(context, answer) for context, answer in held if tuple(context) not in known]
print(len(data), "examples,", len(known), "different contexts")
print(len(new), "of", len(held), "held-out examples have a context that was never seen")
</script>
<script type="text/x-python" data-part="solution">
def examples(names, back=3):
    out = []
    for name in names:
        ids = [0] * back + [ID[s] for s in name] + [0]     # 0 is the dot: start and end
        for i in range(back, len(ids)):
            out.append((ids[i - back:i], ids[i]))          # the ids just before place i, and the id at i
    return out

for context, answer in examples(["nila"]):
    print("".join(SYMBOLS[i] for i in context), "->", SYMBOLS[answer], "  ", context, answer)

data, held = examples(TRAIN), examples(HELD)
known = {tuple(context) for context, _ in data}
new = [(context, answer) for context, answer in held if tuple(context) not in known]
print(len(data), "examples,", len(known), "different contexts")
print(len(new), "of", len(held), "held-out examples have a context that was never seen")
</script>
<script type="text/x-python" data-part="check">
_e = examples(["nila"])
assert all(len(_c) == 3 for _c, _ in _e), f"Every context needs exactly 3 ids. Yours have {[len(_c) for _c, _ in _e]}. Slice from i - back up to i."
assert _e[0] == ([0, 0, 0], ID["n"]), f"The first example of nila is three dots, then n. Yours is {_e[0]}. The slice must stop before place i, or the answer is in the question."
assert _e[-1] == ([ID["i"], ID["l"], ID["a"]], 0), "The last example is ila, then the end."
assert len(data) == 5663 and len(new) == 32
</script>
<div data-hint>A slice <code>ids[a:b]</code> starts at <code>a</code> and stops before <code>b</code>.</div>
<div data-hint><code>ids[i - back:i]</code></div>
</py-cell>

These are the same 5,663 examples as before, with more context in each.

### Step 2: forward

`net["E"]` is the embedding table. `net["H"]` has a row of weights for each hidden neuron, and `net["O"]` one for each possible answer. The `1.0` at the end of a list is what the bias is multiplied with.

<py-cell id="s2-forward" title="Step 2 · letters in, probabilities out" uses="names_lab,name_net">
<script type="text/x-python" data-part="starter">
def forward(net, context):
    x = [v for symbol in context for v in ____] + [1.0]           # look up the rows and join them
    h = [math.tanh(dot(row, x)) for row in net["H"]] + [1.0]      # 16 hidden neurons
    return x, h, softmax([dot(row, ____) for row in net["O"]])    # 20 scores, then probabilities

net = new_net()
x, h, p = forward(net, [ID["m"], ID["o"], ID["s"]])
print("joined:", [round(v, 2) for v in x[:-1]])
print("hidden:", len(h) - 1, " out:", len(p), " sum:", round(sum(p), 6))
print("the end after mos:", round(p[0], 3))
</script>
<script type="text/x-python" data-part="solution">
def forward(net, context):
    x = [v for symbol in context for v in net["E"][symbol]] + [1.0]   # look up the rows and join them
    h = [math.tanh(dot(row, x)) for row in net["H"]] + [1.0]          # 16 hidden neurons
    return x, h, softmax([dot(row, h) for row in net["O"]])           # 20 scores, then probabilities

net = new_net()
x, h, p = forward(net, [ID["m"], ID["o"], ID["s"]])
print("joined:", [round(v, 2) for v in x[:-1]])
print("hidden:", len(h) - 1, " out:", len(p), " sum:", round(sum(p), 6))
print("the end after mos:", round(p[0], 3))
</script>
<script type="text/x-python" data-part="check">
_x, _h, _p = forward(net, [1, 2, 3])
assert len(_x) == 10, f"Three rows of 3 numbers and the 1.0 make 10. Yours has {len(_x)}. Look up net['E'][symbol]."
assert _x[:3] == net["E"][1] and _x[6:9] == net["E"][3], "The rows should stand in the order of the letters."
_want = softmax([dot(_r, _h) for _r in net["O"]])
assert max(abs(_a - _b) for _a, _b in zip(_p, _want)) < 1e-12, "The scores should be made from the 16 hidden values h, and not from x: the output layer reads the hidden layer."
</script>
<div data-hint>The row of a symbol is <code>net["E"][symbol]</code>.</div>
<div data-hint>The output layer reads the hidden layer: <code>dot(row, h)</code>.</div>
</py-cell>

An untrained network gives everything about 5%. Its loss on the held-out names is 2.995, almost exactly `log(20)` = 2.996: it knows nothing, which is a healthy start.

### Step 3: one example moves all three tables

This is [backpropagation](#/l/1-neural-networks/backprop-build-micrograd-2) written out by hand for this one network. Start with the blame at the output, `p - y`: what it said, minus what happened. Send it back through each table. On the way, tanh multiplies by its own slope, `1 - v * v`.

`move(table, blames, inputs, rate)` is supplied. It moves each weight against its slope, by `rate` × its row's blame × the input it was multiplied with.

<py-cell id="s3-step" title="Step 3 · back through the network" uses="names_lab,name_net" needs="s2-forward">
<script type="text/x-python" data-part="starter">
def step(net, context, answer, rate):
    x, h, p = forward(net, context)
    blame = p[:]
    blame[answer] -= ____                                            # y is 1 for the symbol that came
    to_h = [dot(blame, column) for column in zip(*net["O"])][:-1]    # back through O
    to_h = [g * (1 - v * v) for g, v in zip(to_h, h)]                # back through tanh
    to_x = [dot(to_h, column) for column in zip(*net["H"])]          # back through H: 9 slopes, one per joined number
    move(net["O"], blame, h, rate)
    move(net["H"], to_h, x, rate)
    for place, symbol in enumerate(context):
        part = to_x[place * 3 : place * 3 + 3]                       # the slopes for this letter's row
        net["E"][symbol] = [____ for w, g in zip(net["E"][symbol], part)]   # w is the number, g its slope
    return -math.log(p[answer])

net = new_net()
example = ([0, 0, ID["n"]], ID["i"])                                 # a name starts with n, then comes i
print("row of n before", [round(v, 3) for v in net["E"][ID["n"]]])
for turn in range(4):
    print("loss", round(step(net, *example, 0.1), 3))
print("row of n after ", [round(v, 3) for v in net["E"][ID["n"]]])
</script>
<script type="text/x-python" data-part="solution">
def step(net, context, answer, rate):
    x, h, p = forward(net, context)
    blame = p[:]
    blame[answer] -= 1                                               # y is 1 for the symbol that came
    to_h = [dot(blame, column) for column in zip(*net["O"])][:-1]    # back through O
    to_h = [g * (1 - v * v) for g, v in zip(to_h, h)]                # back through tanh
    to_x = [dot(to_h, column) for column in zip(*net["H"])]          # back through H: 9 slopes, one per joined number
    move(net["O"], blame, h, rate)
    move(net["H"], to_h, x, rate)
    for place, symbol in enumerate(context):
        part = to_x[place * 3 : place * 3 + 3]                       # the slopes for this letter's row
        net["E"][symbol] = [w - rate * g for w, g in zip(net["E"][symbol], part)]
    return -math.log(p[answer])

net = new_net()
example = ([0, 0, ID["n"]], ID["i"])                                 # a name starts with n, then comes i
print("row of n before", [round(v, 3) for v in net["E"][ID["n"]]])
for turn in range(4):
    print("loss", round(step(net, *example, 0.1), 3))
print("row of n after ", [round(v, 3) for v in net["E"][ID["n"]]])
</script>
<script type="text/x-python" data-part="check">
_n, _before = new_net(), new_net()
_first, _second = step(_n, *example, 0.1), step(_n, *example, 0.1)
assert _second < _first, f"The loss went from {_first:.3f} to {_second:.3f}. It should fall. The blame of the right answer is p - 1."
_s = slopes(_before, *example)["E"][ID["n"]]
_n = new_net(); step(_n, *example, 0.1)
_want = [_w - 0.1 * _g for _w, _g in zip(_before["E"][ID["n"]], _s)]
assert max(abs(_a - _b) for _a, _b in zip(_n["E"][ID["n"]], _want)) < 1e-9, "The row of n moved the wrong way or by the wrong amount. Go against the slope: w - rate * g."
assert _n["E"][ID["z"]] == _before["E"][ID["z"]], "The row of z should not move: z is not in this example."
</script>
<div data-hint>For the symbol that came, <code>y</code> is 1, so its blame is <code>p - 1</code>.</div>
<div data-hint>A step goes against the slope: <code>w - rate * g</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="The example dot dot n, then i. Only the rows of the dot and of n move. The row of z stays.">
  <text x="14" y="32" font-size="19">example:  . . n  →  i</text>
  <path class="ink hl" d="M14 50 L150 50 L150 74 L14 74 Z M14 82 L150 82 L150 106 L14 106 Z"/>
  <text x="24" y="69" font-size="17">row of the dot</text>
  <text x="24" y="101" font-size="17">row of n</text>
  <path class="ink" d="M14 114 L150 114 L150 138 L14 138 Z"/>
  <text x="24" y="133" font-size="17" class="soft">row of z</text>
  <path class="ink" d="M160 62 L190 62 M182 55 L192 62 L182 69 M160 94 L190 94 M182 87 L192 94 L182 101"/>
  <text x="202" y="82" font-size="18">these two move</text>
  <text x="202" y="132" font-size="17" class="soft">not looked up: stays</text>
</svg>
</figure>

One step takes the loss of this example from 2.978 to 2.714. The row of `n` has moved, and the row of `z` has not. **The embedding is trained like any other weight.** The lookup only decides which rows take part.

### Step 4: train, and compare with the tables

One pass means 5,663 steps, each on a random example. The step size, the [[learning rate|learning-rate]], falls from 0.1 to 0.01 on the way, so that the last steps are small. (With 0.1 all the way, the result is 1.997 and not 1.778.) [Learning-rate schedules](#/l/1-neural-networks/learning-rate-schedules) explains why.

The tables get their best chance: we tried eight amounts of [[smoothing]], from 0.01 to 1, and kept the best for each.

The cell ends by writing names with the supplied `net_name`. It starts with three dots, draws one symbol from the network's probabilities, drops the oldest of the three, adds the drawn one, and repeats until it draws the dot.

<py-cell id="s4-train" title="Step 4 · one pass over the names" uses="names_lab,name_net" needs="s1-examples,s2-forward,s3-step">
<script type="text/x-python" data-part="starter">
def train(net, data, seed=5):
    roll, steps = dice(seed), len(data)
    for t in range(steps):
        context, answer = data[int(roll() * steps)]
        rate = 0.1 - 0.09 * t / steps
        ____                                       # learn from this one example
    return net

def loss(net, data):
    return sum(-math.log(forward(net, c)[2][a]) for c, a in data) / ____

net = train(new_net(), data)
for back, add in [(1, 0.01), (2, 0.05), (3, 0.1)]:
    print(f"table, {back} back   {mean_loss(count_table(TRAIN, back), HELD, back, add):.3f}")
print(f"network         {loss(net, held):.3f}   (on its own names {loss(net, data):.3f})")
print(f"on the {len(new)} unseen contexts: network {loss(net, new):.3f}, table {math.log(20):.3f}")
roll = dice(1)
print([net_name(net, roll) for _ in range(8)])
</script>
<script type="text/x-python" data-part="solution">
def train(net, data, seed=5):
    roll, steps = dice(seed), len(data)
    for t in range(steps):
        context, answer = data[int(roll() * steps)]
        rate = 0.1 - 0.09 * t / steps
        step(net, context, answer, rate)           # learn from this one example
    return net

def loss(net, data):
    return sum(-math.log(forward(net, c)[2][a]) for c, a in data) / len(data)

net = train(new_net(), data)
for back, add in [(1, 0.01), (2, 0.05), (3, 0.1)]:
    print(f"table, {back} back   {mean_loss(count_table(TRAIN, back), HELD, back, add):.3f}")
print(f"network         {loss(net, held):.3f}   (on its own names {loss(net, data):.3f})")
print(f"on the {len(new)} unseen contexts: network {loss(net, new):.3f}, table {math.log(20):.3f}")
roll = dice(1)
print([net_name(net, roll) for _ in range(8)])
</script>
<script type="text/x-python" data-part="check">
_l = loss(net, held)
assert _l < 100, f"The loss is {_l:.0f}. That is the total. Divide by the number of examples, len(data)."
assert _l < 2.9, f"The loss is {_l:.3f}, about log(20), so nothing was learned. Call step(net, context, answer, rate) for every example."
assert abs(_l - 1.7781) < 0.002, f"After one pass the held-out loss should be 1.778. Yours is {_l:.3f}. Is the rate the one computed in the line above?"
</script>
<div data-hint>You wrote the function in step 3. It needs the net, the context, the answer and the rate.</div>
<div data-hint><code>step(net, context, answer, rate)</code>, and divide by <code>len(data)</code>.</div>
</py-cell>

| Model | Loss on held-out names |
|---|---|
| table, 1 back | 1.972 |
| table, 2 back | 1.864 |
| table, 3 back | 2.079 |
| network, 3 back, one pass | **1.778** |

The bigram lesson's numbers for these tables were 2.012, 2.013 and 2.326, because it added 1 to every cell.

On the 32 examples whose context was never seen, the table can only say `log(20)` = 2.996. The network scores 0.912.

One warning about our own result. This random start was the luckiest of five: the others gave 1.819 to 1.833. All five beat the best table.

## Break it

<break-it id="b1">

**Experiment 1: take out the bend.** We train the same network again without tanh. The 16 hidden numbers are then plain weighted sums. It still has 560 numbers and still sees three letters.

<predict-q id="b1-p" kind="choice">

The network with tanh reached 1.778. Without it?

- About the same: the number of weights did not change
- <span data-correct>Worse than the best count table (1.864)</span>
- About 2.996: it cannot learn anything

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · no tanh" uses="names_lab,name_net">
<script type="text/x-python" data-part="starter">
data, held = examples(TRAIN), examples(HELD)
bent = train(new_net(), data)
flat = train(new_net(bend=False), data)
print(f"with tanh     {net_loss(bent, held):.3f}")
print(f"without tanh  {net_loss(flat, held):.3f}")
for before in ("mil", "ill"):
    for label, net in (("with", bent), ("without", flat)):
        p = net_probs(net, before)
        print(f"after {before}, {label:7} tanh:  e or i {p['e'] + p['i']:.0%}   another l {p['l']:.0%}")
</script>
</py-cell>

<div slot="why">

**1.925.** Without a bend, each letter can only *add* its own points to each score. The network cannot express "this letter **and** that one".

`ill` shows it. After one `l` a name may go on in several ways. After two, there is always a vowel. That takes an "and": an `l` now, *and* an `l` before it. With tanh the network gives `e` or `i` 92%. Without it, 39%.

<figure class="hand-note">
<svg viewBox="0 0 440 122" role="img" aria-label="Without tanh: points for l here plus points for l there. With tanh: only if both.">
  <text x="14" y="34" font-size="19">no bend:</text>
  <text x="120" y="34" font-size="18">points for l  +  points for l</text>
  <text x="14" y="78" font-size="19">bend:</text>
  <text x="120" y="78" font-size="18">l  and  l  →  a vowel, surely</text>
  <path class="ink hl" d="M118 86 Q230 93 356 85"/>
  <text x="14" y="112" font-size="16" class="soft">a sum cannot say “only if both”</text>
</svg>
</figure>

More training does not repair it: after 20 passes it has 1.85, and the network with tanh about 1.69. The [MLP lesson](#/l/1-neural-networks/an-mlp) shows the same limit with XOR.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: lose the order.** We sort the three letters before the network sees them. `len`, `nel` and `eln` all arrive as `eln`. It has the same letters, the same weights and the same training.

<predict-q id="b2-p" kind="choice">

A table that looks **one** letter back has 1.972. The network that sees three letters without their order gets…

- a lower loss: three letters tell more than one
- about the same loss
- <span data-correct>a higher loss</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · sorted letters" uses="names_lab,name_net">
<script type="text/x-python" data-part="starter">
def jumble(data):
    return [(sorted(context), answer) for context, answer in data]

data, held = examples(TRAIN), examples(HELD)
net = train(new_net(), jumble(data))
print(f"in order  {net_loss(train(new_net(), data), held):.3f}")
print(f"sorted    {net_loss(net, jumble(held)):.3f}")
</script>
</py-cell>

<div slot="why">

**2.135.** It no longer knows which letter came last, and that is the most useful one: after a vowel comes a consonant.

The network knew the order only because each place has its own weights: the first three joined numbers always come from the oldest letter. Joining keeps the order. Adding up the rows would lose it, just like sorting.

Remember this for the transformer. Its attention step has no fixed places, so [position has to be added](#/l/3-transformer/positional-encoding) on purpose.

</div>
</break-it>

## In real models

**This is the design of a 2003 paper.** Its first test, on the Brown corpus, had a vocabulary of 16,383 words. The network's [[perplexity]] on the test text (a grade made from the loss, [explained next](#/l/2-language-models/perplexity)) was about 24% lower than that of the best count model. Size was the hard part: on a second, larger text they ran only 5 passes, "over 3 weeks using 40 CPUs".

**Karpathy's makemore has the same model.** His notebook looks 3 characters back with 27 symbols, 10 numbers for each and 200 hidden neurons: 11,897 numbers. After 200,000 steps with 32 examples each it prints 2.126 on the training names and 2.170 on the names kept for checking. Do not compare that with our 1.778: other names, other symbols.

**What survived.** GPT-style models still begin with an embedding table and end with a score for every token, a softmax and the loss you used here. What was replaced is the middle. Our network has a separate weight for each place, so its window is fixed when you build it. Attention removes that limit.

**What to take to work:**

- **Train on the real job.** The embedding got useful without any labels for "similar". The task of predicting was enough.
- **Give the baseline its best settings.** Against the tables with add-one we would have reported a much larger win.
- **Report more than one random start** when the gap is small.

## Go deeper

### Where the slopes come from

Write the network as four lines, for one example with the answer $y$:

$$x = [E_{c_1}, E_{c_2}, E_{c_3}] \qquad h = \tanh(Hx) \qquad p = \text{softmax}(Oh) \qquad L = -\log p_y$$

(The biases are inside `H` and `O`, through the extra 1.) Now go backwards.

1. **Scores.** The slope of $L$ for score $i$ is $p_i - y_i$. You met this in the bigram lesson. Call the list `blame`.
2. **O.** Weight $O_{ij}$ was multiplied with $h_j$, so its slope is $\text{blame}_i \cdot h_j$.
3. **Hidden.** $h_j$ fed all 20 scores, so its slope is the sum over all of them: $\sum_i \text{blame}_i O_{ij}$. That is `dot(blame, column)`.
4. **Through tanh.** The slope of $\tanh$ at a point where it gives $h_j$ is $1 - h_j^2$. Multiply.
5. **H and x.** The same two rules again, one layer down.
6. **E.** The nine slopes for $x$ are the slopes for the three rows that were copied into it. If a letter stands in two places, its row gets both.

When $h_j$ is close to 1 or −1, step 4 multiplies by almost 0, and nothing behind that neuron learns. Reading that from a histogram is the subject of [activations, gradients and normalisation](#/l/2-language-models/batchnorm-and-activations).

### Exercise: find the wrong table

Hand-written slopes fail quietly: the loss often still falls, only less. The test is to nudge one weight, look at the loss, and compare. This is a [[gradient check|gradient-check]].

A colleague's version has one bug. Write the nudge, and let the three results tell you where to look.

<py-cell id="d1-check" title="Harder 1 · check slopes by nudging" uses="names_lab,name_net">
<script type="text/x-python" data-part="setup">
def colleague(net, context, answer):
    x, h, p = forward(net, context)
    blame = p[:]
    blame[answer] -= 1
    to_h = [dot(blame, column) for column in zip(*net["O"])][:-1]
    to_x = [dot(to_h, column) for column in zip(*net["H"])]
    E = [[0.0] * 3 for _ in SYMBOLS]
    for place, symbol in enumerate(context):
        E[symbol] = [a + b for a, b in zip(E[symbol], to_x[place * 3 : place * 3 + 3])]
    return {"E": E, "H": [[g * v for v in x] for g in to_h], "O": [[g * v for v in h] for g in blame]}
</script>
<script type="text/x-python" data-part="starter">
def nudged(net, context, answer, table, row, column, by=0.0001):
    """The slope of the loss for one number, measured and not derived."""
    numbers = net[table][row]
    keep = numbers[column]
    numbers[column] = keep + by
    up = -math.log(forward(net, context)[2][answer])
    numbers[column] = keep - by
    down = -math.log(forward(net, context)[2][answer])
    numbers[column] = ____                                 # leave the net as you found it
    return ____

net, context, answer = new_net(), [ID["n"], ID["i"], ID["n"]], ID["a"]
for who, claimed in (("ours", slopes(net, context, answer)), ("colleague", colleague(net, context, answer))):
    for table in "OHE":
        worst = max(abs(nudged(net, context, answer, table, r, c) - claimed[table][r][c])
                    for r in range(len(net[table])) for c in range(len(net[table][0])))
        print(f"{who:10} {table}  largest difference {worst:.7f}")
</script>
<script type="text/x-python" data-part="solution">
def nudged(net, context, answer, table, row, column, by=0.0001):
    """The slope of the loss for one number, measured and not derived."""
    numbers = net[table][row]
    keep = numbers[column]
    numbers[column] = keep + by
    up = -math.log(forward(net, context)[2][answer])
    numbers[column] = keep - by
    down = -math.log(forward(net, context)[2][answer])
    numbers[column] = keep                                 # leave the net as you found it
    return (up - down) / (2 * by)

net, context, answer = new_net(), [ID["n"], ID["i"], ID["n"]], ID["a"]
for who, claimed in (("ours", slopes(net, context, answer)), ("colleague", colleague(net, context, answer))):
    for table in "OHE":
        worst = max(abs(nudged(net, context, answer, table, r, c) - claimed[table][r][c])
                    for r in range(len(net[table])) for c in range(len(net[table][0])))
        print(f"{who:10} {table}  largest difference {worst:.7f}")
</script>
<script type="text/x-python" data-part="check">
_n = new_net()
_a = nudged(_n, context, answer, "O", 1, 0)
assert _n["O"] == new_net()["O"], "The weight did not come back to its old value. Put keep back before you return."
_b = slopes(_n, context, answer)["O"][1][0]
assert abs(_a - 2 * _b) > 1e-6, "Your slope is twice too large. From keep - by to keep + by the weight moved by 2 * by."
assert abs(_a - _b) < 1e-6, f"The slope of this weight is {_b:.5f}. Yours is {_a:.5f}. Divide the change of the loss, up - down, by the change of the weight, 2 * by."
</script>
<div data-hint>Put <code>keep</code> back.</div>
<div data-hint>The weight moved by <code>2 * by</code> in all, and the loss by <code>up - down</code>.</div>
</py-cell>

Our three tables agree with the nudges. The colleague's `O` is right, and `H` and `E` are wrong. So the mistake lies between them, on the way back from `O` to `H`: the factor `1 - v * v` for tanh is missing. A gradient check does not only say *that* something is wrong. The first table that disagrees says *where*.

Notice the context: `nin` has `n` in two places. Code that overwrites the row of `n` instead of adding passes on `mos` and fails here. Pick such an example for your test.

### What each size buys

One pass each, same seed. The first row is the network of this lesson.

| Numbers per symbol | Hidden neurons | Held-out loss |
|---|---|---|
| 3 | 16 | 1.778 |
| 1 | 16 | 2.082 |
| 2 | 16 | 1.873 |
| 10 | 16 | 1.713 |
| 3 | 4 | 1.922 |
| 3 | 64 | 1.823 |

One number per symbol is too little: `e` and `i` must be told from `a`, `o`, `u`, and vowels from consonants, all on one line. More hidden neurons were not better after a single pass. These are single runs, and the five starts above differed by up to 0.055, so do not read much into small gaps.

Looking one letter further back costs 3 more weights for each hidden neuron, 48 in all. In a table it costs 20 times as many rows.

### More passes

After 20 passes the held-out loss is about 1.69, and about 1 name in 100 breaks the vowel rule. After one pass it was 14%. Copies of training names rise from 3% to between 4% and 5%. The bigram lesson's three-letter table copied 13%.

There is a trap in "about". Change one starting weight in its 15th digit, and after 20 passes the loss differs in its second decimal place. Small rounding differences grow over 113,260 steps. After one pass you do not see them. So a fixed seed does not promise the same trained model on another machine. Test for a range, not for a number.

### The rows after training

After one pass the closest row to `e` is `i`, and to `i` it is `e`. For `a` the closest two are `u` and `o`. For `d` they are `v` and `m`. The two vowel groups of our name program were never mentioned to the network. They came out because they change what may follow.

### Exercise: mix the network with a table

The paper reports that mixing the network's probabilities with those of a count model "always helps to reduce perplexity". Try it: `share` of the network, and the rest from the table that looks two letters back.

<py-cell id="d2-blend" title="Harder 2 · two models, one answer" uses="names_lab,name_net">
<script type="text/x-python" data-part="starter">
net = train(new_net(), examples(TRAIN))
two = count_table(TRAIN, 2)

def blend_loss(share):
    total = count = 0
    for name in HELD:
        for before, after in follows(name, 3):
            from_net = net_probs(net, before)[after]
            from_table = next_probs(two, ____, 0.05)[after]      # this table knows only two letters
            p = ____
            total += -math.log(p)
            count += 1
    return total / count

for share in (0, 0.3, 0.5, 0.7, 1):
    print(f"{share:.0%} network   {blend_loss(share):.3f}")
</script>
<script type="text/x-python" data-part="solution">
net = train(new_net(), examples(TRAIN))
two = count_table(TRAIN, 2)

def blend_loss(share):
    total = count = 0
    for name in HELD:
        for before, after in follows(name, 3):
            from_net = net_probs(net, before)[after]
            from_table = next_probs(two, before[-2:], 0.05)[after]   # this table knows only two letters
            p = share * from_net + (1 - share) * from_table
            total += -math.log(p)
            count += 1
    return total / count

for share in (0, 0.3, 0.5, 0.7, 1):
    print(f"{share:.0%} network   {blend_loss(share):.3f}")
</script>
<script type="text/x-python" data-part="check">
_t, _n = blend_loss(0), blend_loss(1)
assert abs(_t - 1.8640) < 0.002, f"With share 0 only the table speaks: 1.864. Yours is {_t:.3f}. It needs the last two letters, before[-2:]."
assert abs(_n - 1.7781) < 0.002, f"With share 1 only the network speaks: 1.778. Yours is {_n:.3f}."
assert abs(blend_loss(0.7) - 1.7606) < 0.002, "The two shares must add up to 1: share * from_net + (1 - share) * from_table."
</script>
<div data-hint><code>before[-2:]</code> is the last two letters.</div>
<div data-hint>The shares add up to 1, so the mix is a list of probabilities again.</div>
</py-cell>

At 70% network the mix has 1.761, better than either alone. The two models are wrong in different places, and an average is rarely wrong as badly as the worse one. The price is that you run and maintain two models.

### Did we choose on the test?

We looked at the held-out names while choosing the smoothing and the sizes, so those numbers are a little flattering, to both sides. The clean way is a set that no choice has touched ([overfitting and splits](#/l/1-neural-networks/overfitting-and-splits)). Our name program can write 200 more names. On those the network has 1.765 after one pass, the best table 1.856 and the mix 1.750. The order holds.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Loss stays near 2.996 | The step is never called, or the rate is 0 | Repeat one example: its loss must fall |
| First loss far above `log(20)` | Output weights start too large | Print the loss before training |
| Loss is suspiciously close to 0 | The answer is inside the context (slice one too long) | Print the examples of one name |
| Loss falls, but stops early | A wrong slope | Gradient check, table by table |
| Rows of the embedding never move | `E` left out of the update | Compare the row of a used letter before and after |
| Loss jumps to 10 or more | Learning rate too high | Try a rate 10 times smaller |

### In production

- **A fixed window is a hard edge.** This model cannot see a fourth letter, ever. If a user's key fact lies outside the window, no training helps.
- **Embedding rows of rare tokens are barely trained.** A row moves only when its token appears. A token that never appears in training keeps its random row, and the model still answers with confidence.
- **Reading one example at a time is slow.** Real training averages the slopes of many examples in one step, because the hardware does them together. Karpathy's notebook uses 32.

### Harder exercises

1. Look four letters back (`examples(names, 4)` and `new_net(back=4)`). Does the held-out loss fall?
2. Freeze `E` at its random start and train only the other two tables. How much was the embedding worth?
3. Let four hidden neurons compete with 16 again, but give both 5 passes. Does the gap close?

### Interview questions

**Why does a neural language model beat an n-gram table on contexts it has never seen?**
The table's rows are independent, so an unseen context has no information. The network computes its answer from shared embedding rows and shared weights, so what it learned in similar contexts carries over. In our test: loss 0.912 against 2.996.

**How is an embedding table trained?**
By backpropagation, like any weight. The rows are copied into the input of the next layer, so the slopes for that input are the slopes for those rows. Only the rows in the example move.

**What does the hidden layer add?**
Combinations. Without a bend, each position adds its own points to the score. With it the model can react to "this and that together". Ours went from 1.778 to 1.925 without tanh.

**What are the limits of this design, and what replaced it?**
The window is fixed, each position has its own weights, and all positions are squeezed into one hidden layer. Recurrent networks and then attention removed the fixed window.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What happens to three letters on their way through this model?

<div slot="answer">

Each one fetches its row from the same embedding table. The rows are joined in order (9 numbers), go through 16 neurons with tanh, and give a score for each of the 20 symbols. Softmax turns the scores into probabilities.

</div>
</recall-q>
<recall-q id="r2">

Why can the network answer after `mos`, which it never saw, when a three-letter table cannot?

<div slot="answer">

A table's rows share nothing. The network reuses the rows of `m`, `o` and `s` and the same weights, all trained in other names such as `dos` and `mus`. On unseen contexts it had a loss of 0.912 against 2.996.

</div>
</recall-q>
<recall-q id="r3">

What broke when tanh was removed, and what broke when the letters were sorted?

<div slot="answer">

Without tanh each letter can only add its own points, so "an `l` after an `l`" cannot be expressed: 1.925 instead of 1.778. Sorted letters lose the order, and with it the last letter: 2.135, worse than looking one letter back.

</div>
</recall-q>
</recall-set>

Next: [perplexity](#/l/2-language-models/perplexity), one number for grading all of these models.

## Resources

<res-list ids="bengio-2003-neural-lm,karpathy-makemore-2-video,karpathy-makemore-2-notebook,karpathy-makemore-repo"></res-list>
