---
id: 2-language-models/perplexity
title: Perplexity
build: One number for how unsure a language model is, worked out by hand for three colours, then for every model you have built in this module.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["probability-distribution-basics", "count-table-language-model"]
widget: perplexity
sources:
  - Jurafsky and Martin, Speech and Language Processing, chapter 3 (draft) | https://web.stanford.edu/~jurafsky/slp3/3.pdf | 2026-08-19
  - Hugging Face Transformers, Perplexity of fixed-length models | https://huggingface.co/docs/transformers/perplexity | opened 2026-12-26
  - Bengio, Ducharme, Vincent and Jauvin, A Neural Probabilistic Language Model | https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf | 2003-02
---

Your models of this module have losses such as 1.864 and 1.778. Which is better is clear. How good either one *is* you cannot say, because nobody has a feeling for "1.778 nats". Perplexity is the same loss, turned back into a number you can picture. You will also learn four ways in which it is reported wrongly.

### What runs on this page

Everything is computed in your browser, in plain Python. The models are the count tables of [A bigram model](#/l/2-language-models/bigram-model) and the small network of [An MLP language model](#/l/2-language-models/mlp-language-model). The text is the same 1,000 made-up names: 800 to learn from, 200 held out. Numbers about other models are other people's, and each has its source.

## Predict

<predict-q id="p-colours" kind="choice">

A tiny language has three words: `red`, `green`, `blue`. Your model says red 80%, green 10%, blue 10%, every time. The test text is `red red red red blue`. On average, the model is as unsure as somebody choosing between how many equally likely words?

- 3, because there are three words
- <span data-correct>A little under 2</span>
- 1.25, because 1 / 0.8 is 1.25

<div slot="reveal">

**1.89.** It is less than 3, because the model usually expects the right word. It is more than 1.25, because one of the five words was `blue`, and there the model was at 1 in 10. You will work out this number by hand below. The example comes from the textbook of Jurafsky and Martin.

</div>
</predict-q>

## Play

Pick a model and type a name. Every symbol shows the probability the model gave to it. The doors show the result: the model is as unsure as if it had to choose between that many equal doors, at every step.

1. Choose **Knows nothing**. How many doors, for any name?
2. Choose **1 letter back** and compare `vime` with `emma`. Which symbol costs the most?
3. Move the smoothing to 0. What happens to `emma`, and to the models in the list below?
4. Find the model and the smoothing with the lowest number on the held-out names.

<ppl-desk id="desk"></ppl-desk>

The player builds the number for your name, one symbol at a time.

<flow-player flow="one-name-one-number" input-from="#desk" title="From surprises to one number"></flow-player>

## The idea

### By hand

Take the five words from above. The model gave them 0.8, 0.8, 0.8, 0.8 and 0.1.

The probability of the whole text is the product: 0.04096. That number is hard to use, because every longer text has a smaller one. We want a number **per word**.

So ask: which single probability, used five times, gives the same product? That is the fifth root of 0.04096, which is 0.528. Turn it over: 1 / 0.528 = **1.89**. That is the [[perplexity]]. The text was as hard for the model as five choices between 1.89 equally likely words.

<predict-q id="p-even" kind="number" answer="3">

Another model gives each of the three colours 1/3. What is its perplexity on the same text?

<div slot="reveal">

**3.** The product is (1/3)⁵, its fifth root is 1/3, and turned over it is 3. A model that spreads its bets evenly over N words has perplexity N, whatever the text is.

</div>
</predict-q>

### It is the loss, with the log undone

With hundreds of words the product becomes too small for a computer. So we add logs. The average of `-log(p)` is the [cross-entropy loss](#/l/1-neural-networks/entropy-and-cross-entropy), and `exp` undoes the log:

`perplexity = exp(average of -log(p))`

For the five words: the four reds cost 0.223 each and the blue costs 2.303. The average is 0.639, and `exp(0.639)` = 1.89.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 206" role="img" aria-label="Loss 0 is perplexity 1, certain. Loss 1.778 is 5.92. Loss 2.996 is 20, knows nothing about 20 symbols.">
  <text x="14" y="30" font-size="20">loss</text><text x="150" y="30" font-size="20">perplexity</text>
  <path class="ink" d="M14 38 L262 38"/>
  <text x="14" y="68" font-size="18">0</text><text x="150" y="68" font-size="18">1</text><text x="184" y="68" font-size="15" class="soft">certain</text>
  <text x="14" y="98" font-size="18">1.778</text><text x="150" y="98" font-size="18">5.92</text>
  <text x="14" y="128" font-size="18">2.996</text><text x="150" y="128" font-size="18">20</text><text x="184" y="128" font-size="15" class="soft">no idea</text>
  <path class="ink" d="M76 92 L132 92 M124 85 L134 92 L124 99"/>
  <text x="88" y="84" font-size="15">exp</text>
  <path class="ink hl" d="M146 104 Q170 109 194 103"/>
  <text x="14" y="168" font-size="17">same order, same winner.</text>
  <text x="14" y="190" font-size="16" class="soft">only easier to picture</text>
</svg>
</figure>

<predict-q id="p-two" kind="number" answer="4">

A model gives the first word 1/2 and the second 1/8. What is the perplexity of these two words? (The product is 1/16.)

<div slot="reveal">

**4.** The square root of 1/16 is 1/4, turned over 4. It is not the average of 2 and 8, which is 5. Perplexity averages the *logs*.

</div>
</predict-q>

Three fixed points to remember: **1** is certain and right every time. **The size of the vocabulary** is knowing nothing, so a training run that starts near it has started well: it spreads its bets evenly and has not learned anything yet. **Above that** is worse than knowing nothing: confident and wrong.

## Code along

Three steps. Replace each `____` and press **Run**.

### Step 1: the number

<py-cell id="s1-ppl" title="Step 1 · perplexity from probabilities">
<script type="text/x-python" data-part="starter">
import math

def perplexity(probs):
    """probs: what the model gave to each symbol that really came."""
    average = sum(____ for p in probs) / len(probs)
    return ____

print("even colours  ", round(perplexity([1/3] * 5), 3))
print("mostly red    ", round(perplexity([0.8, 0.8, 0.8, 0.8, 0.1]), 3))
print("only the reds ", round(perplexity([0.8] * 4), 3))
</script>
<script type="text/x-python" data-part="solution">
import math

def perplexity(probs):
    """probs: what the model gave to each symbol that really came."""
    average = sum(-math.log(p) for p in probs) / len(probs)
    return math.exp(average)

print("even colours  ", round(perplexity([1/3] * 5), 3))
print("mostly red    ", round(perplexity([0.8, 0.8, 0.8, 0.8, 0.1]), 3))
print("only the reds ", round(perplexity([0.8] * 4), 3))
</script>
<script type="text/x-python" data-part="check">
_q = perplexity([1/2, 1/8])
assert _q > 1, f"Perplexity is never below 1. Yours is {_q:.3f}. The surprise of a probability is -log(p), with the minus."
assert abs(_q - 5) > 1e-6, "5 is the average of 2 and 8. Average the logs first, and undo the log at the end."
assert abs(_q - 1.386) > 0.01, "1.386 is the loss. Undo the log: math.exp(average)."
assert abs(_q - 4) < 1e-9, f"For 1/2 and 1/8 the perplexity is 4. Yours is {_q:.3f}. Use math.log with math.exp: the two must have the same base."
assert abs(perplexity([1/3] * 5) - 3) < 1e-9
</script>
<div data-hint>The surprise of <code>p</code> is <code>-math.log(p)</code>.</div>
<div data-hint>Undo the log with <code>math.exp(average)</code>.</div>
</py-cell>

Any base works if you undo it with the same one. With bits it is `2 ** average`.

### Step 2: grade every model of this module

`given(back, add, names)` should collect the probability of **every** symbol in **all** names, the end marks included, in one list. A table that looks 0 letters back only knows how common each letter is.

Loaded for you: `count_table`, `next_probs` and `follows` from the bigram lesson, and the network, trained for one pass. `forward(net, context)` returns three things, and the third, `[2]`, is the list of probabilities the network gives to each possible next symbol.

<py-cell id="s2-models" title="Step 2 · five models, one scale" uses="names_lab,name_net" needs="s1-ppl">
<script type="text/x-python" data-part="starter">
tables = {back: count_table(TRAIN, back) for back in (0, 1, 2, 3)}

def given(back, add, names):
    out = []
    for name in names:
        for before, after in follows(name, back):
            probs = next_probs(tables[back], before, add)
            out.append(____)                              # what it gave to the symbol that came
    return out

def network_given(net, names):
    return [forward(net, context)[2][answer] for context, answer in examples(names)]

test = ____                                               # which names are a fair test: TRAIN or HELD?
print(f"knows nothing      {perplexity([1/20] * 10):5.2f}")
for back, add in [(0, 0.01), (1, 0.01), (2, 0.05), (3, 0.1)]:
    print(f"table, {back} back      {perplexity(given(back, add, test)):5.2f}")
net = train(new_net(), examples(TRAIN))
print(f"network, 3 back    {perplexity(network_given(net, test)):5.2f}")
</script>
<script type="text/x-python" data-part="solution">
tables = {back: count_table(TRAIN, back) for back in (0, 1, 2, 3)}

def given(back, add, names):
    out = []
    for name in names:
        for before, after in follows(name, back):
            probs = next_probs(tables[back], before, add)
            out.append(probs[after])                      # what it gave to the symbol that came
    return out

def network_given(net, names):
    return [forward(net, context)[2][answer] for context, answer in examples(names)]

test = HELD                                               # which names are a fair test: TRAIN or HELD?
print(f"knows nothing      {perplexity([1/20] * 10):5.2f}")
for back, add in [(0, 0.01), (1, 0.01), (2, 0.05), (3, 0.1)]:
    print(f"table, {back} back      {perplexity(given(back, add, test)):5.2f}")
net = train(new_net(), examples(TRAIN))
print(f"network, 3 back    {perplexity(network_given(net, test)):5.2f}")
</script>
<script type="text/x-python" data-part="check">
assert test == HELD, "The tables have counted the names in TRAIN, so that would be an exam with the answers known. Use the held-out names, HELD."
_g = given(2, 0.05, HELD)
assert len(_g) == 1402, f"The 200 names have 1,402 symbols with their end marks. Your list has {len(_g)}."
_v = perplexity(_g)
assert _v > 5, f"Your perplexity is {_v:.2f}, which is too good. Take the probability of the symbol that came, probs[after], and not the highest one."
assert abs(_v - 6.4511) < 0.001, f"Two letters back should have 6.45 on the held-out names. Yours is {_v:.2f}."
</script>
<div data-hint><code>probs</code> is a dictionary: symbol to probability. Which symbol came?</div>
<div data-hint>Grade on names the model has not counted: <code>HELD</code>.</div>
</py-cell>

| Model | Loss | Perplexity |
|---|---|---|
| knows nothing | 2.996 | 20 |
| table, 0 back (letters only) | 2.741 | 15.50 |
| table, 1 back | 1.972 | 7.18 |
| table, 2 back | 1.864 | 6.45 |
| table, 3 back | 2.079 | 8.00 |
| network, 3 back | 1.778 | **5.92** |

Each table has its best smoothing here. With add-one, the bigram lesson's 2.012 is a perplexity of 7.48.

Now you can say it in a meeting: "at each letter the network is as unsure as a choice between six, and the best table between six and a half". The network is 8% lower. That sounds smaller than the climb from 20, and it should.

### Step 3: two workers, one number

Real test sets are split over many machines. Each worker returns its own perplexity and the number of symbols it graded. How do you put them together?

<py-cell id="s3-merge" title="Step 3 · merge the parts" uses="names_lab,name_net" needs="s1-ppl,s2-models">
<script type="text/x-python" data-part="starter">
def merge(parts):
    """parts: a list of (perplexity, number of symbols), one from each worker."""
    total = sum(____ * n for value, n in parts)            # back to a sum of surprises
    count = sum(n for value, n in parts)
    return ____

short = [name for name in HELD if len(name) <= 5]
long = [name for name in HELD if len(name) > 5]
parts = [(perplexity(probs), len(probs)) for probs in (given(2, 0.05, short), given(2, 0.05, long))]
print("workers      ", [(round(value, 2), n) for value, n in parts])
print("plain average", round((parts[0][0] + parts[1][0]) / 2, 2))
print("merged       ", round(merge(parts), 2))
print("in one go    ", round(perplexity(given(2, 0.05, HELD)), 2))
</script>
<script type="text/x-python" data-part="solution">
def merge(parts):
    """parts: a list of (perplexity, number of symbols), one from each worker."""
    total = sum(math.log(value) * n for value, n in parts)   # back to a sum of surprises
    count = sum(n for value, n in parts)
    return math.exp(total / count)

short = [name for name in HELD if len(name) <= 5]
long = [name for name in HELD if len(name) > 5]
parts = [(perplexity(probs), len(probs)) for probs in (given(2, 0.05, short), given(2, 0.05, long))]
print("workers      ", [(round(value, 2), n) for value, n in parts])
print("plain average", round((parts[0][0] + parts[1][0]) / 2, 2))
print("merged       ", round(merge(parts), 2))
print("in one go    ", round(perplexity(given(2, 0.05, HELD)), 2))
</script>
<script type="text/x-python" data-part="check">
_m = merge([(2, 1), (8, 1)])
assert abs(_m - 5) > 1e-6, "You averaged the perplexities. Go back to logs first: math.log(value) is the worker's average surprise."
assert abs(_m - 4) < 1e-9, f"One symbol at perplexity 2 and one at 8 make 4. Yours is {_m:.3f}. Take math.log(value) on the way in, and math.exp(total / count) once on the way out."
assert abs(merge([(2, 3), (8, 1)]) - 2 ** 1.5) < 1e-9, "A worker with three times as many symbols counts three times as much: multiply by n, and divide by the total count."
</script>
<div data-hint>The log of a perplexity is the average surprise. Times <code>n</code>, it is the sum.</div>
<div data-hint><code>math.exp(total / count)</code></div>
</py-cell>

The workers have 7.23 on 465 symbols and 6.10 on 937. The plain average, 6.66, is wrong. Merged correctly it is 6.45, the same as in one go. Averaging one perplexity for each of the 200 names is worse still: 6.92, for the same model and the same text. **Pass sums and counts between machines, and take `exp` once, at the very end.** Our workers returned a perplexity and a count, which works only because `log(value) * n` gives the sum back. Sending the sum itself saves that detour.

<figure class="hand-note">
<svg viewBox="0 0 440 138" role="img" aria-label="Each worker sends a sum of surprises and a count. Add the sums, add the counts, divide, then exp once.">
  <text x="14" y="34" font-size="18">worker 1:  sum, count</text>
  <text x="14" y="68" font-size="18">worker 2:  sum, count</text>
  <path class="ink" d="M196 28 L226 46 M196 64 L226 52 M214 48 L228 48 L218 38"/>
  <text x="238" y="54" font-size="18">add, divide, exp once</text>
  <path class="ink hl" d="M236 62 Q320 69 412 61"/>
  <text x="14" y="116" font-size="18">(7.23 + 6.10) / 2</text>
  <path class="ink no" d="M10 112 L156 108"/>
  <text x="172" y="116" font-size="16" class="soft">not the average of answers</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: grade it on its own names.** We take the table that looks three letters back, with no smoothing, and measure it on the 800 names it counted.

For comparison there is a lower limit. The names come from a small program that makes random choices, and we know its rules. Somebody who knew those rules perfectly would still be unsure about each choice. Their perplexity on these 800 names is **4.80**. (You compute it in Go deeper.)

<predict-q id="b1-p" kind="choice">

What perplexity does the table report on its own names?

- About 8, as on the held-out names
- A little above 4.80
- <span data-correct>Below 4.80</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · its own names" uses="names_lab" needs="s1-ppl">
<script type="text/x-python" data-part="starter">
table = count_table(TRAIN, 3)

def graded(names, add):
    return perplexity([next_probs(table, before, add)[after] for name in names for before, after in follows(name, 3)])

print("own names, nothing added  ", round(graded(TRAIN, 0), 2))
print("own names, 0.1 added      ", round(graded(TRAIN, 0.1), 2))
print("held-out names, 0.1 added ", round(graded(HELD, 0.1), 2))
</script>
</py-cell>

<div slot="why">

**4.18.** The table claims to predict random choices better than the program that makes them. That is not possible with honest means. It has seen the answers: many rows were filled by one or two names, and there it is nearly certain.

On the held-out names the same table has 8.00, and with nothing added it would have no finite number at all.

In real work you do not know the limit, but the lesson holds. The textbook says that the model must be built "without any knowledge of the test set, or else the perplexity will be artificially low". If a perplexity looks too good, look for the test text in the training data before you celebrate.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a better number, worse names.** The same table again, with two amounts of smoothing: 0.1, which gives the best perplexity (8.00), and 0.001, which gives a much worse one (11.99). We let both write 1,000 names and count how many break the rule of the list: no name mixes `e i` with `a o u`.

<predict-q id="b2-p" kind="choice">

Which version writes names that follow the rule more often?

- The one with perplexity 8.00
- <span data-correct>The one with perplexity 11.99</span>
- Both about equally often

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · number against task" uses="names_lab" needs="s1-ppl">
<script type="text/x-python" data-part="starter">
table = count_table(TRAIN, 3)
for add in (0.1, 0.001):
    value = perplexity([next_probs(table, before, add)[after] for name in HELD for before, after in follows(name, 3)])
    roll = dice(1)
    names = [write_name(table, roll, 3, add) for _ in range(1000)]
    broken = sum(mixed(name) for name in names) / 1000
    print(f"add {add:<6} perplexity {value:5.2f}   rule broken {broken:.1%}   {names[:4]}")
</script>
</py-cell>

<div slot="why">

**The one with the worse number: 0.6% against 36.9%.**

Perplexity punishes one thing above all: giving a tiny probability to something that then happens. More smoothing insures against that, so the number improves. But the insurance also gives a small chance to every wrong letter, in every step. When the model writes, those chances are drawn.

<figure class="hand-note">
<svg viewBox="0 0 440 128" role="img" aria-label="Add 0.1: perplexity 8.00, rule broken 36.9 percent. Add 0.001: perplexity 11.99, rule broken 0.6 percent.">
  <text x="110" y="30" font-size="18">perplexity</text><text x="250" y="30" font-size="18">rule broken</text>
  <path class="ink" d="M14 38 L366 38"/>
  <text x="14" y="66" font-size="18">add 0.1</text><text x="124" y="66" font-size="18">8.00</text><text x="268" y="66" font-size="18">36.9%</text>
  <text x="14" y="96" font-size="18">add 0.001</text><text x="124" y="96" font-size="18">11.99</text><text x="268" y="96" font-size="18">0.6%</text>
  <path class="ink hl" d="M118 72 Q142 77 166 71 M262 102 Q286 107 312 101"/>
  <text x="14" y="122" font-size="16" class="soft">two tests, two winners</text>
</svg>
</figure>

So perplexity grades *how well it predicts other people's text*. It does not grade *what it writes*, or whether that is useful. The textbook says the same: an improvement in perplexity "does not guarantee" an improvement in the task, and should be confirmed by a test on the real task.

</div>
</break-it>

## In real models

**Classic numbers.** The textbook trains count models on 38 million words of the Wall Street Journal and tests them on 1.5 million. Knowing only how common each word is gives 962. One word back gives 170, two words back 109. It is the same pattern as our 15.50 and 7.18, on real text, where the next item is a whole word and not a letter.

**One model, two numbers.** Hugging Face's guide measures GPT-2 Large on one text, WikiText-2. Cut into separate blocks of 1,024 tokens, it gets **19.44**. With overlapping blocks, so that every token sees more of what came before, it gets **16.44**. Nothing about the model changed. The first token of each separate block has to be guessed with no context at all.

**It belongs to models that predict the next token.** The same guide says that the metric is "not well defined for masked language models like BERT", which see the words on both sides.

**What to take to work:**

- **Next to every perplexity, write four things:** the text, the tokenizer, how much context each token saw, and whether end marks count. If one differs, do not compare.
- **Use it to compare versions of one model** on one fixed text: after more training, after a change of data, after making the model smaller.
- **Do not use it to choose a chat model.** Test that on your task ([your first eval](#/l/8-building/first-eval)).

## Go deeper

### Why the root and the exp are the same thing

For a text of $N$ symbols with the probabilities $p_1 \dots p_N$, the textbook defines

$$\text{perplexity} = \left(p_1 \cdot p_2 \cdots p_N\right)^{-1/N}$$

Take the log. The product becomes a sum, and the exponent comes to the front:

$$\log(\text{perplexity}) = -\frac{1}{N}\left(\log p_1 + \dots + \log p_N\right) = \text{loss}$$

So perplexity is `exp(loss)`. It is a geometric mean of the numbers $1/p$. That explains two things you saw. A single $p = 0$ makes it infinite. And it can never be averaged like ordinary numbers.

A **difference in loss is a ratio in perplexity**. The network and the best table are 0.086 nats apart, and `exp(0.086)` is 1.09: the table's perplexity is 1.09 times as high. This ratio is the same whether both models are good or bad, so ratios are the better way to report progress. Bengio's paper did: "about 24%" lower than the best count model on one text, "about 8%" on another.

### Unsure where?

One average hides a lot. Here is the table that looks two letters back, by the place of the symbol in the name (places with at least 100 names):

| Symbol number | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| Perplexity | 16.7 | 5.7 | 9.7 | 4.2 | 6.6 | 4.6 | 4.4 |

The first letter is almost pure guessing: 16.7 out of 20. Later symbols, where the choice is often between a few vowels, are far easier. This explains step 3: short names contain a larger share of first letters, so they score worse. It also explains GPT-2's 19.44. Cutting a text into blocks creates more beginnings.

When you compare two models, look at a breakdown like this one. The average may move because the *mix* of texts changed.

### Exercise: the lowest possible number

Even a perfect model is unsure when the world is. For real text nobody knows how low perplexity can go. For our names we do, because we have the recipe:

- `e i` or `a o u`: one half each. Then every vowel is drawn evenly from that group.
- A start: none with 15%, else one of 15.
- Then one more syllable with 60%, or two with 40%. A syllable is one of 10 middles and a vowel.
- An ending: one of 8 entries, three of them empty.

The chance of a name is found the way you know from [probability](#/l/1-neural-networks/probability): multiply along one way of making it, and add up the different ways. (The recipe also throws away repeated names. We ignore that small effect.)

<py-cell id="d1-floor" title="Harder 1 · the limit" uses="names_lab,name_net" needs="s1-ppl">
<script type="text/x-python" data-part="starter">
def rest(text, vowels, syllables):
    """The chance that `syllables` more syllables and an ending give exactly this text."""
    if syllables == 0:
        return ENDS.count(text) / len(ENDS)
    total = 0
    for m in MIDDLES:
        if text.startswith(m) and text[len(m):len(m) + 1] in vowels:
            total += 1 / len(MIDDLES) * 1 / len(vowels) * rest(text[len(m) + 1:], vowels, syllables - 1)
    return total

def chance(name):
    total = 0
    for vowels in VOWELS.values():
        for start, p in [("", 0.15)] + [(s, 0.85 / len(STARTS)) for s in STARTS]:
            after = name[len(start):]
            if name.startswith(start) and after[:1] in vowels:
                either = ____                              # one more syllable (60%), or two (40%)
                total += 0.5 * p / len(vowels) * either
    return total

def limit(names):
    surprise = sum(-math.log(chance(name)) for name in names)
    return math.exp(surprise / ____)                       # per symbol, end marks included

print("one name:", chance("vime"))
print("held-out names ", round(limit(HELD), 2))
print("training names ", round(limit(TRAIN), 2))
net = train(new_net(), examples(TRAIN))
print("network, held-out", round(math.exp(net_loss(net, examples(HELD))), 2))
</script>
<script type="text/x-python" data-part="solution">
def rest(text, vowels, syllables):
    """The chance that `syllables` more syllables and an ending give exactly this text."""
    if syllables == 0:
        return ENDS.count(text) / len(ENDS)
    total = 0
    for m in MIDDLES:
        if text.startswith(m) and text[len(m):len(m) + 1] in vowels:
            total += 1 / len(MIDDLES) * 1 / len(vowels) * rest(text[len(m) + 1:], vowels, syllables - 1)
    return total

def chance(name):
    total = 0
    for vowels in VOWELS.values():
        for start, p in [("", 0.15)] + [(s, 0.85 / len(STARTS)) for s in STARTS]:
            after = name[len(start):]
            if name.startswith(start) and after[:1] in vowels:
                either = 0.6 * rest(after[1:], vowels, 1) + 0.4 * rest(after[1:], vowels, 2)
                total += 0.5 * p / len(vowels) * either
    return total

def limit(names):
    surprise = sum(-math.log(chance(name)) for name in names)
    return math.exp(surprise / sum(len(name) + 1 for name in names))   # per symbol, end marks included

print("one name:", chance("vime"))
print("held-out names ", round(limit(HELD), 2))
print("training names ", round(limit(TRAIN), 2))
net = train(new_net(), examples(TRAIN))
print("network, held-out", round(math.exp(net_loss(net, examples(HELD))), 2))
</script>
<script type="text/x-python" data-part="check">
_want = 0.5 * 0.85 / 15 / 2 * 0.6 / 10 / 2 * 3 / 8
assert abs(chance("vime") - _want) < 1e-12, f"vime has one more syllable (m, e) and an empty ending. Its chance is {_want:.7f}, yours is {chance('vime'):.7f}. Take 0.6 * rest(..., 1) + 0.4 * rest(..., 2), on after[1:]."
_l = limit(HELD)
assert _l < 100, f"Your limit is {_l:.0f}. That is per name. Divide by the number of symbols, which is len(name) + 1 for each name."
assert abs(_l - 6.3) > 0.2, "Count the end mark of each name too: len(name) + 1."
assert abs(_l - 4.8563) < 0.001, f"On the held-out names the limit is 4.86. Yours is {_l:.2f}."
</script>
<div data-hint><code>0.6 * rest(after[1:], vowels, 1) + 0.4 * rest(after[1:], vowels, 2)</code></div>
<div data-hint>Every name has <code>len(name) + 1</code> symbols.</div>
</py-cell>

The limit is 4.86 on the held-out names. The network has 5.92, the best table 6.45. So of the way from the best table to perfect, the network has gone about a third. "How far from the floor" says more than "how far from 20", when you know the floor.

In the words of the [entropy lesson](#/l/1-neural-networks/entropy-and-cross-entropy): the limit is the entropy of the source, and the distance to it is the part that training can remove. On a small sample a model can land a little below it by luck. A result clearly below it means a leak.

### Exercise: is 8% real?

The network won on 117 of the 200 names, so it lost on 83. Would it still win with 200 other names? Draw 200 names from our 200, with repeats allowed, and compute the ratio again, 1,000 times. This is the [[bootstrap]].

<py-cell id="d2-boot" title="Harder 2 · how sure is the difference?" uses="names_lab,name_net" needs="s1-ppl,s2-models">
<script type="text/x-python" data-part="starter">
table_cost = [sum(-math.log(p) for p in given(2, 0.05, [name])) for name in HELD]
net_cost = [sum(-math.log(p) for p in network_given(net, [name])) for name in HELD]
symbols = [len(name) + 1 for name in HELD]

def ratio(ids):
    """The table's perplexity divided by the network's, on these names."""
    gap = sum(____ for i in ids)                         # how much more surprise the table had
    return math.exp(gap / sum(symbols[i] for i in ids))

roll = dice(1)
draws = sorted(ratio([int(roll() * 200) for _ in range(200)]) for _ in range(1000))
print("ratio on our 200 names  ", round(ratio(range(200)), 3))
low = draws[____]                                        # leave out the lowest 2.5% of the 1,000 draws
print("95% of the draws between", round(low, 3), "and", round(draws[974], 3))
</script>
<script type="text/x-python" data-part="solution">
table_cost = [sum(-math.log(p) for p in given(2, 0.05, [name])) for name in HELD]
net_cost = [sum(-math.log(p) for p in network_given(net, [name])) for name in HELD]
symbols = [len(name) + 1 for name in HELD]

def ratio(ids):
    """The table's perplexity divided by the network's, on these names."""
    gap = sum(table_cost[i] - net_cost[i] for i in ids)  # how much more surprise the table had
    return math.exp(gap / sum(symbols[i] for i in ids))

roll = dice(1)
draws = sorted(ratio([int(roll() * 200) for _ in range(200)]) for _ in range(1000))
print("ratio on our 200 names  ", round(ratio(range(200)), 3))
low = draws[25]                                          # leave out the lowest 2.5% of the 1,000 draws
print("95% of the draws between", round(low, 3), "and", round(draws[974], 3))
</script>
<script type="text/x-python" data-part="check">
_r = ratio(range(200))
assert _r > 1, f"Your ratio is {_r:.3f}. The table has more surprise than the network, so table minus network is positive."
assert abs(_r - 1.0899) < 0.001, f"The ratio should be 1.090. Yours is {_r:.3f}. Compare the two models on the same name i."
assert low == draws[25], "2.5% of 1,000 draws is 25. The draws are sorted, so take the one at place 25."
</script>
<div data-hint>Same name, two costs: <code>table_cost[i] - net_cost[i]</code>.</div>
<div data-hint>2.5% of 1,000 is 25.</div>
</py-cell>

The ratio is 1.090, and 95% of the draws lie between 1.055 and 1.128. All of that is above 1, so other names of this kind would very likely give the same winner. We drew whole **names**, not letters, because the letters of one name belong together. And this covers the choice of test names only. A different random start of the network is another source of luck, and the MLP lesson measured that one.

### The same model in bigger pieces

Let the table with 6.45 grade the same names, and count its symbols in chunks of two letters. The probability of a chunk is the product of its two letters, so the total surprise does not change. There are now 753 chunks and not 1,402 symbols, and the perplexity is **32.17**.

Same model, same text, same total. This is why two models with different [[tokenizers|tokenizer]] cannot be compared by perplexity. Hugging Face's guide says that tokenization "has a direct impact on a model's perplexity", and the textbook that two models are only comparable "if they use identical vocabularies".

The repair is to divide by something both share. Total surprise in [[bits|bit]] divided by the number of symbols in the plain text gives **2.69 bits per symbol** here, whatever the tokens are.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Infinite, or a math error | Something had probability 0 | Print the symbols with `p == 0` |
| Below 1 | Missing minus, or a sum of probabilities | It must be 4 for `[1/2, 1/8]` |
| Two scripts disagree a little | One averages over batches or texts, not over symbols | Compare total surprise and count, not the result |
| 2 raised to a loss in nats | Bases mixed | `exp` with `log`, `2 **` with `log2` |
| Suddenly much better | The padding that fills short texts is counted, and it is easy to predict | Count the symbols you grade |
| Too good to be true | Test text in the training data | Search for test sentences in the training set |

### In production

- **Store totals.** Save total surprise and symbol count for each document. From those you can compute every average later, for any slice.
- **Watch it over time on a fixed text.** A jump after a release that should change nothing, such as a new serving library, is a cheap alarm.
- **On live traffic it mixes two things.** If perplexity rises, the model may be worse, or the users may have started to write differently.

### Harder exercises

1. Compute the perplexity of the network by place in the name, as in the table above. At which place does it beat the table most?
2. Leave the end marks out of the average. Which model gains most, and why?
3. Mix the network with the table, as in the MLP lesson, and place the result between 4.86 and 5.92.

### Interview questions

**What does a perplexity of 6 mean?**
On average, the model is as unsure about each token as somebody who chooses between 6 equally likely ones. It does not mean that it is right one time in six.

**How does it relate to the training loss?**
It is `exp` of the average cross-entropy in nats. Lower loss and lower perplexity always go together. A difference in loss is a ratio in perplexity.

**Two papers report 12 and 15. Is the first model better?**
You cannot tell before you know that the text, the tokenizer, the context and the treatment of end marks are the same. The same count table gives 6.45 per letter and 32.17 per chunk of two.

**When would you ship the model with the worse perplexity?**
When it does better on the task. In our test the table with 11.99 broke the rule in 0.6% of its names, and the one with 8.00 in 36.9%.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

How do you compute perplexity from the probabilities a model gave, and what do the values 1 and "vocabulary size" mean?

<div slot="answer">

Average `-log(p)` over every symbol that came, then take `exp`. 1 means certain and right every time. The vocabulary size (20 for our symbols) means knowing nothing.

</div>
</recall-q>
<recall-q id="r2">

Two workers report 7.23 and 6.10. Why is the result not 6.66?

<div slot="answer">

Perplexity averages logs, and the workers graded different numbers of symbols (465 and 937). Go back to sums of surprise and counts, add, divide, and take `exp` once: 6.45.

</div>
</recall-q>
<recall-q id="r3">

A colleague's model has a lower perplexity than yours. What do you ask before you believe it is better?

<div slot="answer">

Was the test text kept out of training? Same text, same tokenizer, same context, end marks counted the same way? And does it do better on the real task? In our test the table with the better number wrote far worse names.

</div>
</recall-q>
</recall-set>

Next: [activations, gradients and normalisation](#/l/2-language-models/batchnorm-and-activations), where you look inside a network whose loss will not go down.

## Resources

<res-list ids="jurafsky-martin-ngram-chapter,hf-perplexity,bengio-2003-neural-lm"></res-list>
