---
id: 2-language-models/bigram-model
title: A bigram model
build: A language model that is one table: count which letter follows which, write new names from it, and measure its loss.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["count-table-language-model", "probability-distribution-basics"]
widget: bigram-model
sources:
  - Karpathy, The spelled-out intro to language modeling: building makemore | https://www.youtube.com/watch?v=PaCmpygFfXo | 2022-09-07
  - Karpathy, makemore part 1 notebook (bigrams) | https://github.com/karpathy/nn-zero-to-hero/blob/master/lectures/makemore/makemore_part1_bigrams.ipynb | opened 2026-12-26
  - Karpathy, makemore README | https://github.com/karpathy/makemore | opened 2026-12-26
  - Jurafsky and Martin, Speech and Language Processing, chapter 3 (draft) | https://web.stanford.edu/~jurafsky/slp3/3.pdf | 2026-08-19
---

Every language model does the same three jobs: give a probability to whatever may come next, write by drawing from those probabilities, and get a grade on real text. In this lesson you build the smallest model that does all three. It has one table and no neural network, and the later models of this module are measured against it.

### What runs on this page

Everything here is computed in your browser. The model learns from 1,000 made-up names. A small program glued them together from syllables, so they are not a list of people (a few may match a real name by chance). It counts 800 of them. The other 200 are held out to test it.

## Predict

<predict-q id="p-babble" kind="choice">

A model looks at one letter and says which letter may come next. That is all it knows: not the letter before, not how long the name is so far. It learned from 800 names such as `vime`, `sharuth` and `firelli`. What does it write?

- Random letters, such as `snnzgosgtglosb`
- <span data-correct>Things that nearly sound like names, some of them far too short or too long</span>
- Mostly names copied from its list

<div slot="reveal">

**Nearly names.** Ten in a row, as they came: `ten`, `zilede`, `nuth`, `sarnoren`, `th`, `bidodeliremu`, `iro`, `kondullllullles`, `nir`, `athilallllovindomen`.

You can say most of them. But `th` is not a name, and `kondullllullles` forgot how many times it had written `l`. Of 2,000 names it wrote, 11 were in its list. The first option is a real sample too, from a model that knows nothing.

</div>
</predict-q>

## Play

The coloured square is the whole model. One row for each letter, one column for the letter that comes next, brighter for more often.

1. Choose the row `h`. Where does the name most often go after an `h`? Then compare `v` and `n`.
2. Write names, a few times. Look for one that is too long.
3. Score `emma`. One pair costs far more than the others. Which one, and why?
4. Switch to your own list. Type ten words of one kind (cities, dishes) and write some.

<name-maker id="maker"></name-maker>

The player writes one name with the table and the dice from the box above.

<flow-player flow="one-name-from-a-table" input-from="#maker" title="One name, letter by letter"></flow-player>

## The idea

### A name is a handful of examples

Take the name `nila`. Put a dot at both ends, for "start" and "end": `.nila.` Now read it in pairs.

`.n` `ni` `il` `la` `a.`

Each pair is one example: "after this letter came that one". Two symbols in a row are called a **[[bigram]]**.

<predict-q id="p-pairs" kind="number" answer="9">

How many examples does the name `firnuths` give? It has 8 letters.

<div slot="reveal">

**9.** Every letter is predicted once, and then the end is predicted too. Our 800 names give 5,663 examples.

</div>
</predict-q>

The dot does two jobs. Its row says how names begin. Its column says where they end. Without it the model could not start, and it could not stop.

### Count, then divide

Three names, `nila`, `lina` and `nina`, give this table. Check a cell or two by hand.

| after | . | a | i | l | n | total |
|---|---|---|---|---|---|---|
| **.** | | | | 1 | 2 | 3 |
| **a** | 3 | | | | | 3 |
| **i** | | | | 1 | 2 | 3 |
| **l** | | 1 | 1 | | | 2 |
| **n** | | 2 | 2 | | | 4 |

Divide a row by its total, and it is a list of probabilities. After `n`: `a` 2/4, `i` 2/4.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 196" role="img" aria-label="The model is a table. One row in: the letter you are on. One list of probabilities out: the letter that comes next.">
  <text x="12" y="30" font-size="20">the whole model:</text>
  <path class="ink" d="M20 48 L150 48 L150 150 L20 150 Z M20 74 L150 74 M20 100 L150 100 M20 126 L150 126"/>
  <path class="ink hl" d="M16 76 L154 76 L154 99 L16 99 Z"/>
  <text x="28" y="94" font-size="17">n</text>
  <text x="62" y="94" font-size="17">2  2</text>
  <path class="ink" d="M160 88 L184 88 M176 81 L186 88 L176 95"/>
  <text x="194" y="86" font-size="18">a  50%</text>
  <text x="194" y="110" font-size="18">i  50%</text>
  <text x="12" y="180" font-size="17" class="soft">look up a row. divide by its total.</text>
</svg>
</figure>

<predict-q id="p-nina" kind="number" answer="0.5" accept="0.5|1/2|50%|.5" tolerance="0.001">

The toy model is on `l`. With what probability is the next letter `i`?

<div slot="reveal">

**0.5.** Row `l` holds 2 examples, and one of them is `li`. It does not matter how the model got to `l`.

</div>
</predict-q>

That last point is the weakness of the design, and it has a name: the **[[Markov assumption|markov-assumption]]**. The next symbol depends only on the last one (or, in bigger versions, the last few). It is false for names and for language. It is what makes the model small: 20 symbols, 20 rows, 400 cells.

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `TRAIN` (800 names), `HELD` (200 names), `SYMBOLS` (the dot and the 19 letters in use), `dice(seed)`, which makes a repeatable random number generator, and `pick(probs, r)`.

### Step 1: count

<py-cell id="s1-count" title="Step 1 · the table" uses="names_lab">
<script type="text/x-python" data-part="starter">
def count(names):
    table = {}                                     # table["n"]["i"]: how often i came after n
    for name in names:
        text = "." + name + "."
        for before, after in zip(text, ____):      # each symbol with the one that follows it
            row = table.setdefault(before, {})
            row[after] = ____
    return table

for before, row in count(["nila", "lina", "nina"]).items():
    print(before, row)
table = count(TRAIN)
print("after v:", table["v"])
</script>
<script type="text/x-python" data-part="solution">
def count(names):
    table = {}                                     # table["n"]["i"]: how often i came after n
    for name in names:
        text = "." + name + "."
        for before, after in zip(text, text[1:]):  # each symbol with the one that follows it
            row = table.setdefault(before, {})
            row[after] = row.get(after, 0) + 1
    return table

for before, row in count(["nila", "lina", "nina"]).items():
    print(before, row)
table = count(TRAIN)
print("after v:", table["v"])
</script>
<script type="text/x-python" data-part="check">
_t = count(["nila", "lina", "nina"])
assert _t.get("n") != {"n": 4}, "Every letter follows itself in your table. Shift the second text by one: text[1:]."
assert "." in _t and any("." in _r for _r in _t.values()), "The dots are missing. Go through text, which has a dot at both ends, and not through name."
assert _t["n"] == {"i": 2, "a": 2}, f"After n came i twice and a twice. Your row is {_t['n']}. Take the count so far, row.get(after, 0), and add 1."
assert sum(sum(_r.values()) for _r in _t.values()) == 15, "Three names of 4 letters give 5 examples each, 15 in all."
</script>
<div data-hint><code>text[1:]</code> is the text without its first symbol. Zipped with <code>text</code>, it gives neighbours.</div>
<div data-hint><code>row.get(after, 0) + 1</code></div>
</py-cell>

This is all the training there is: one pass, no loss, no learning rate.

### Step 2: a row becomes probabilities

Only 143 of our 400 cells ever got a count. The others would be 0, which claims "impossible". So we may add a small number to every cell first. That is [[smoothing]], and `add` is how much.

<py-cell id="s2-probs" title="Step 2 · one row, as probabilities" uses="names_lab" needs="s1-count">
<script type="text/x-python" data-part="starter">
def probs(row, add=1):
    total = sum(row.values()) + ____               # what did the smoothing add to the whole row?
    return {s: ____ / total for s in SYMBOLS}

plain, smooth = probs(table["v"], add=0), probs(table["v"])
for s in [".", "a", "e", "i", "o", "u", "z"]:
    print(f"v{s}  plain {plain[s]:.3f}   add one {smooth[s]:.3f}")
</script>
<script type="text/x-python" data-part="solution">
def probs(row, add=1):
    total = sum(row.values()) + add * len(SYMBOLS) # what did the smoothing add to the whole row?
    return {s: (row.get(s, 0) + add) / total for s in SYMBOLS}

plain, smooth = probs(table["v"], add=0), probs(table["v"])
for s in [".", "a", "e", "i", "o", "u", "z"]:
    print(f"v{s}  plain {plain[s]:.3f}   add one {smooth[s]:.3f}")
</script>
<script type="text/x-python" data-part="check">
_row = {"a": 3, "i": 1}
_p = probs(_row, add=0)
assert abs(_p["a"] - 0.75) < 1e-9, f"With add=0, a row of 3 and 1 gives a 3/4. Yours gives {_p['a']}. Divide the count by the row's total."
assert len(_p) == 20 and _p["z"] == 0, "Letters that never came should be listed too, with a count of 0: row.get(s, 0)."
_q = probs(_row, add=1)
assert abs(sum(_q.values()) - 1) < 1e-9, f"With add=1 your row adds up to {sum(_q.values()):.3f}, not 1. Every one of the 20 cells grew by add, so the total grows by add * len(SYMBOLS). Is the count in brackets before you divide?"
assert abs(_q["a"] - 4 / 24) < 1e-9, f"(3 + 1) / (4 + 20) is 0.167. Yours is {_q['a']:.3f}."
</script>
<div data-hint>The smoothing adds <code>add</code> to each of the <code>len(SYMBOLS)</code> cells.</div>
<div data-hint><code>(row.get(s, 0) + add)</code>, with the brackets, divided by the total.</div>
</py-cell>

After `v` came only vowels. Add-one gives `vz` a chance of 0.006, and `vi` pays for it: 0.261 becomes 0.235.

### Step 3: write a name

`pick(probs, r)` lays the probabilities end to end on a line from 0 to 1 and returns the symbol under the number `r`. A likely letter has a wide slice, so it is hit often. This is [sampling](#/l/0-start/sampling).

<py-cell id="s3-write" title="Step 3 · write" uses="names_lab" needs="s1-count,s2-probs">
<script type="text/x-python" data-part="starter">
def write(table, roll, limit=40):
    before, name = ".", ""                         # start on the dot
    while len(name) < limit:
        letter = pick(probs(table[____], add=0), roll())
        if letter == ____:                         # when is the name finished?
            break
        name += letter
        before = ____
    return name

roll = dice(3)
print([write(table, roll) for _ in range(10)])
</script>
<script type="text/x-python" data-part="solution">
def write(table, roll, limit=40):
    before, name = ".", ""                         # start on the dot
    while len(name) < limit:
        letter = pick(probs(table[before], add=0), roll())
        if letter == ".":                          # when is the name finished?
            break
        name += letter
        before = letter
    return name

roll = dice(3)
print([write(table, roll) for _ in range(10)])
</script>
<script type="text/x-python" data-part="check">
assert write(count(["nil"]), dice(1)) == "nil", f"A model that saw only the name nil can write only nil. Yours wrote {write(count(['nil']), dice(1))!r}. Look up the row of the letter you are on, stop at the dot, and then move on to the new letter."
_r = dice(3)
_got = [write(table, _r) for _ in range(10)]
assert _got[:3] == ["ten", "zilede", "nuth"], f"With dice(3) the first names should be ten, zilede, nuth. Yours are {_got[:3]}. Call roll() once for each letter."
</script>
<div data-hint>The row to look up is the row of <code>before</code>. The dot means the end.</div>
<div data-hint>After writing a letter, that letter is the new <code>before</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 440 142" role="img" aria-label="The loop: look up the row of the last letter, roll a number, take the letter whose slice it hits, write it, and go back. When the dot is hit, stop.">
  <text x="14" y="40" font-size="19">row of last letter</text>
  <path class="ink" d="M160 34 L186 34 M178 27 L188 34 L178 41"/>
  <text x="196" y="40" font-size="19">roll</text>
  <path class="ink" d="M232 34 L258 34 M250 27 L260 34 L250 41"/>
  <text x="268" y="40" font-size="19">write the letter</text>
  <path class="ink" d="M330 52 Q320 88 200 88 Q90 88 76 56 M69 66 L75 54 L85 63"/>
  <text x="150" y="82" font-size="16" class="soft">again</text>
  <text x="14" y="126" font-size="19">rolled the dot? done.</text>
  <path class="ink hl" d="M12 133 Q90 139 170 132"/>
</svg>
</figure>

### Step 4: a grade

Which of two models is better? Reading samples does not settle it. Take the probability the model gave to each letter that really came, take `-log` of it, and average. That is the [cross-entropy loss](#/l/1-neural-networks/entropy-and-cross-entropy) you know, in [[nats|nat]].

<py-cell id="s4-loss" title="Step 4 · the loss" uses="names_lab" needs="s1-count,s2-probs">
<script type="text/x-python" data-part="starter">
import math

def loss(table, names, add=1):
    total = examples = 0
    for name in names:
        text = "." + name + "."
        for before, after in zip(text, text[1:]):
            p = probs(table.get(before, {}), add)[after]   # what the model gave to the truth
            total += ____
            examples += 1
    return ____

print("knows nothing  ", round(loss({}, HELD), 3))
print("counted names  ", round(loss(table, TRAIN), 3))
print("held-out names ", round(loss(table, HELD), 3))
for name in ["vime", "emma"]:
    print(f"{name:14} ", round(loss(table, [name]), 3))
</script>
<script type="text/x-python" data-part="solution">
import math

def loss(table, names, add=1):
    total = examples = 0
    for name in names:
        text = "." + name + "."
        for before, after in zip(text, text[1:]):
            p = probs(table.get(before, {}), add)[after]   # what the model gave to the truth
            total += -math.log(p)
            examples += 1
    return total / examples

print("knows nothing  ", round(loss({}, HELD), 3))
print("counted names  ", round(loss(table, TRAIN), 3))
print("held-out names ", round(loss(table, HELD), 3))
for name in ["vime", "emma"]:
    print(f"{name:14} ", round(loss(table, [name]), 3))
</script>
<script type="text/x-python" data-part="check">
_l = loss({}, HELD)
assert _l > 0, "The loss is negative. The log of a probability is below 0, so put a minus in front of it."
assert _l < 100, f"The loss is {_l:.0f}. That is the total. Divide by the number of examples."
assert abs(_l - 4.32) > 0.01, "4.322 is the loss in bits. Use the natural log, math.log."
assert abs(_l - math.log(20)) < 1e-6, f"A model that knows nothing gives each of 20 symbols 1/20, so its loss is log(20) = 2.996. Yours is {_l:.3f}. Divide by examples, not by names."
assert abs(loss(table, HELD) - 2.0116) < 0.001, f"On the held-out names the loss should be 2.012. Yours is {loss(table, HELD):.3f}."
</script>
<div data-hint><code>-math.log(p)</code></div>
<div data-hint>The average is <code>total / examples</code>.</div>
</py-cell>

Knowing nothing costs **2.996**, which is `log(20)`. Our table costs **1.967** on the names it counted and **2.012** on names it never saw. The two are close, so it has not simply memorised its list. With 400 cells it hardly can.

`emma` costs 3.085, more than knowing nothing, because `mm` never came in our list. With `add=0` that pair gets probability 0, the loss has no finite value, and Python raises an error.

## Break it

<break-it id="b1">

**Experiment 1: forget the end.** We count again, but leave out the dot at the end of each name. The dot at the start stays.

<predict-q id="b1-p" kind="choice">

How long are the names that this model writes?

- About as long as before
- One or two letters
- <span data-correct>They never end</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · no end mark" uses="names_lab" needs="s1-count,s2-probs,s3-write">
<script type="text/x-python" data-part="starter">
endless = {}
for name in TRAIN:
    text = "." + name                              # no dot at the end
    for before, after in zip(text, text[1:]):
        row = endless.setdefault(before, {})
        row[after] = row.get(after, 0) + 1

roll = dice(3)
for _ in range(3):
    name = write(endless, roll)
    print(len(name), name)
</script>
</py-cell>

<div slot="why">

**They never end.** All three have 40 letters, and only because our loop has a limit. No row gives the dot any probability, so it cannot be drawn.

Stopping is something a model learns, from examples that contain the end. Chat models work the same way: they stop by writing an [[end token|end-token]]. If you train a model further on your own data and the end token is missing from it, expect answers that run on until your token limit. And keep the limit: a loop that waits for a random event needs one.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a rule it cannot see.** Our name program has one rule. The vowels of a name are all from `e i`, or all from `a o u`. So `firelli` and `sharuth` are possible and `rilo` is not. In the list, 0 of 1,000 names break it.

<predict-q id="b2-p" kind="choice">

Of 2,000 names that the bigram model writes, how many break the rule?

- None: it learned from names that all follow it
- <span data-correct>About 4 in 10</span>
- About 9 in 10

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · look one, two and three letters back" uses="names_lab">
<script type="text/x-python" data-part="starter">
for back in (1, 2, 3):                             # how many letters the model looks back
    longer = count_table(TRAIN, back)              # the same counting, with longer rows
    roll = dice(1)
    names = [write_name(longer, roll, back, add=0) for _ in range(2000)]
    broken = sum(mixed(name) for name in names) / 2000
    copied = sum(name in TRAIN for name in names) / 2000
    print(f"{back} back: {len(longer):3} rows   rule broken {broken:.0%}   copied {copied:.1%}   held-out loss {mean_loss(longer, HELD, back):.3f}")
</script>
</py-cell>

<div slot="why">

**40%.** Between two vowels there is always a consonant. When the model has to choose a vowel, it sees only that consonant. The first vowel is out of sight, so the rule is too. More names would not help.

Looking two letters back brings it to 24%, because `th` or `nd` between the vowels still hides the first one. Three letters are enough: 0%.

But read the last column. The held-out loss is 2.012, then 2.013, then **2.326**. The longer table follows the rule and is worse at new names. It has 677 rows for the same 5,663 examples, most of them thin, and it copies 13% of its names. That is the trade of every count table: look further and you run out of examples. The way out is a model whose rows share what they learn: [an MLP language model](#/l/2-language-models/mlp-language-model).

</div>
</break-it>

## In real models

**The interface survived, the table did not.** GPT-style models also take what came before, give a probability to every possible next token, sample, and train on the average `-log(p)`. What changed is everything between: the context is thousands of tokens and not one, and the probabilities are computed, not looked up.

**A table for real tokens is out of reach.** A bigram table needs a row and a column for every token. With a [[vocabulary]] of 50,000 that is 2.5 billion cells, for a model that looks one token back. Two tokens back multiplies it by 50,000 again.

**Where this lesson comes from.** Karpathy's *makemore* does it with the 32,000 most common American baby names of 2018. His notebook has 27 symbols and 228,146 examples. The last loss it shows, for the table learned by gradient descent, is 2.48. Knowing nothing would be `log(27)` = 3.296. You cannot compare his 2.48 with our 2.012: other names, other symbols.

**What to take to work:**

- A bigram count is a fine **baseline**. Ten lines, no training run. A neural model that does not beat it has a bug.
- `log(number of tokens)` is the loss of a model that knows nothing. If a fresh network starts far above that, its first weights are wrong.
- A small count model tells usual strings from odd ones. Go deeper builds a filter with it.

## Go deeper

### Why counting is already the best answer

We never searched for good probabilities. We counted and divided. Why should that be the best this model can do?

Look at one row, for example `v`, with 142 examples. The loss of that row is

$$-\sum_s n_s \log p_s$$

where $n_s$ is how often `s` came and $p_s$ is what the model says. This is cross-entropy, with "the world" being the counted shares $n_s / 142$. It is lowest when the model's list equals the world's ([why](#/l/1-neural-networks/entropy-and-cross-entropy)). So the best $p_s$ is $n_s / 142$. Counting solves it in one step.

Choosing the numbers that make the training text most probable is called **[[maximum likelihood|maximum-likelihood]]**. It is only the best answer for the text you counted. That is why the plain table has the lowest loss on `TRAIN` (1.925), and why it says "impossible" about `emma`.

### The same table, learned by gradient descent

Now forget that counting works. Give every cell a raw score, all 0 at the start. [[Softmax|softmax]] turns a row of scores into probabilities. Then lower the loss by [gradient descent](#/l/1-neural-networks/gradient-descent).

The slope of the loss for one score is short. For an example "after `v` came `i`", the slope for each score in row `v` is

$$\frac{\partial L}{\partial w_s} = p_s - y_s$$

where $y_s$ is 1 for the letter that came and 0 for the others. In words: what you said, minus what happened. Averaged over all 142 examples of the row, it is the model's probability minus the counted share. Rows with more examples count more, so it is multiplied by the row's share of all examples.

<py-cell id="d1-descent" title="Harder 1 · learn the table" uses="names_lab" needs="s1-count">
<script type="text/x-python" data-part="starter">
import math

def softmax(scores):
    top = max(scores.values())                                       # keeps exp from overflowing
    e = {s: math.exp(w - top) for s, w in scores.items()}
    total = sum(e.values())
    return {s: v / total for s, v in e.items()}

def learn(table, steps, rate=50):
    everything = sum(sum(row.values()) for row in table.values())
    W = {before: {s: 0.0 for s in SYMBOLS} for before in table}      # 20 rows of 20 scores
    for _ in range(steps):
        for before, row in table.items():
            n = sum(row.values())
            p = softmax(W[before])
            for s in SYMBOLS:
                slope = (n / everything) * (____)                    # what it says, minus what happened
                W[before][s] -= rate * slope
    return W

def loss_of(W, table):
    everything = sum(sum(row.values()) for row in table.values())
    return sum(-n * math.log(max(softmax(W[b])[s], 1e-300)) for b, row in table.items() for s, n in row.items()) / everything

for steps in (0, 10, 100, 500):
    print(f"{steps:3} steps   loss {loss_of(learn(table, steps), table):.3f}")
print("vi: learned", round(softmax(learn(table, 500)["v"])["i"], 3), " counted", round(37 / 142, 3))
</script>
<script type="text/x-python" data-part="solution">
import math

def softmax(scores):
    top = max(scores.values())                                       # keeps exp from overflowing
    e = {s: math.exp(w - top) for s, w in scores.items()}
    total = sum(e.values())
    return {s: v / total for s, v in e.items()}

def learn(table, steps, rate=50):
    everything = sum(sum(row.values()) for row in table.values())
    W = {before: {s: 0.0 for s in SYMBOLS} for before in table}      # 20 rows of 20 scores
    for _ in range(steps):
        for before, row in table.items():
            n = sum(row.values())
            p = softmax(W[before])
            for s in SYMBOLS:
                slope = (n / everything) * (p[s] - row.get(s, 0) / n)    # what it says, minus what happened
                W[before][s] -= rate * slope
    return W

def loss_of(W, table):
    everything = sum(sum(row.values()) for row in table.values())
    return sum(-n * math.log(max(softmax(W[b])[s], 1e-300)) for b, row in table.items() for s, n in row.items()) / everything

for steps in (0, 10, 100, 500):
    print(f"{steps:3} steps   loss {loss_of(learn(table, steps), table):.3f}")
print("vi: learned", round(softmax(learn(table, 500)["v"])["i"], 3), " counted", round(37 / 142, 3))
</script>
<script type="text/x-python" data-part="check">
_w = learn(table, 10)
_l = loss_of(_w, table)
assert _l < 2.996, f"After 10 steps the loss is {_l:.3f}, above where it started. The slope is p minus the share, not the share minus p."
assert abs(_l - 2.0955) < 0.002, f"After 10 steps the loss should be 2.096. Yours is {_l:.3f}. The share of s in this row is row.get(s, 0) / n."
</script>
<div data-hint>The model says <code>p[s]</code>. The counted share is <code>row.get(s, 0) / n</code>.</div>
<div data-hint><code>p[s] - row.get(s, 0) / n</code></div>
</py-cell>

The loss goes 2.996, 2.096, 1.944, 1.929. It creeps towards 1.925, the loss of plain counting, and `vi` comes out at 0.259 against a counted 0.261. A detour to the same place.

So why take the detour? Because counting only works when the model *is* a table. Put a second layer in the middle and there is nothing to count. The descent does not care: same loss, same `p - y` at the top. Picking row `v` from `W` is also what a network's first layer does with a [[one-hot]] input. This little program is a neural network with one layer.

It never quite arrives, because a probability of 0 needs a score of minus infinity. Stopping early therefore acts like smoothing.

### How much to add

| add | loss on the counted names | loss on held-out names |
|---|---|---|
| 0 | 1.925 | 1.971 |
| 0.1 | 1.930 | 1.976 |
| 1 | 1.967 | 2.012 |
| 10 | 2.192 | 2.230 |
| 100 | 2.699 | 2.715 |

On our held-out names, adding nothing is best. That is luck of the setup: the same small program made both lists, so no unseen pair turns up. One `emma` in the test and the first row is infinite. Real text always has an `emma`. Choose `add` on held-out data of the kind you will meet.

Jurafsky and Martin say that add-one "does not perform well enough to be used in modern n-gram models". Their example shows why. In a corpus with 1,446 different words, the chance of `to` after `want` falls from 0.66 to 0.26, "because too much probability mass is moved to all the zeros". With 20 symbols the damage is small. With 50,000 tokens it is not.

### Exercise: is this string a name?

Turn the model around. It does not write now, it judges. Random keyboard strings should have a high loss, names a low one. Choose the limit so that 99% of the names in `TRAIN` pass. Then test on 200 held-out names and on 200 random strings of the same lengths.

<py-cell id="d2-filter" title="Harder 2 · names against noise" uses="names_lab" needs="s1-count,s2-probs,s4-loss">
<script type="text/x-python" data-part="starter">
score = lambda text: loss(table, [text])

ranked = sorted(score(name) for name in TRAIN)
limit = ____                                       # 99% of the counted names are at or below this

roll = dice(9)
noise = ["".join(SYMBOLS[1 + int(roll() * 19)] for _ in name) for name in HELD]
caught = sum(____ for text in noise)
false_alarms = sum(score(name) > limit for name in HELD)

print("noise looks like", noise[:4])
print(f"limit {limit:.2f}   caught {caught} of 200   false alarms {false_alarms} of 200")
print("missed:", [text for text in noise if score(text) <= limit])
</script>
<script type="text/x-python" data-part="solution">
score = lambda text: loss(table, [text])

ranked = sorted(score(name) for name in TRAIN)
limit = ranked[int(0.99 * len(ranked))]            # 99% of the counted names are at or below this

roll = dice(9)
noise = ["".join(SYMBOLS[1 + int(roll() * 19)] for _ in name) for name in HELD]
caught = sum(score(text) > limit for text in noise)
false_alarms = sum(score(name) > limit for name in HELD)

print("noise looks like", noise[:4])
print(f"limit {limit:.2f}   caught {caught} of 200   false alarms {false_alarms} of 200")
print("missed:", [text for text in noise if score(text) <= limit])
</script>
<script type="text/x-python" data-part="check">
assert limit > 2.3, f"Your limit is {limit:.2f}. The list is sorted from low loss to high, so 99% of the way along is near its end."
assert abs(limit - 2.4988) < 0.02, f"The limit should be near 2.50. Yours is {limit:.2f}. Take the item at position int(0.99 * len(ranked)), not the largest."
assert caught == 199, f"You caught {caught}. Noise is caught when its score is above the limit."
</script>
<div data-hint>In a sorted list, the item at position <code>int(0.99 * len(ranked))</code> has 99% of the list before it.</div>
<div data-hint>Caught means <code>score(text) > limit</code>.</div>
</py-cell>

It catches 199 of 200, with 5 false alarms. The one it misses is `bash`: random, and yet it follows the habits of names. The filter answers "does this look like my list?", not "is this good?". A rare real name from another language would be rejected as noise. If people are on the other end of such a filter, that is a harm and not a rounding error.

### Working in logs

The probability of a whole text is a product of many small numbers. For a few hundred letters it falls below what a computer can store and becomes 0. Adding logs avoids that, which is the second reason for the log in the loss. The textbook puts it as "always stored and computed in log space".

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Names never end | No end mark in the training text | Does any row give the dot a probability? |
| Loss is infinite or `math domain error` | A pair that was never counted, and no smoothing | Print the pairs with `p == 0` |
| Rows do not add up to 1 | The total ignores what smoothing added | `assert abs(sum(p.values()) - 1) < 1e-9` |
| The table looks right but the samples are odd | Rows and columns swapped, or columns divided by their totals | After `v` there should be vowels |
| Always the same name | Taking the most likely letter, or a new seed for every letter | One random generator, made once |
| Held-out loss lower than expected | Held-out names were counted too | Check that the two lists share no name |

### In production

- **Report loss with its context.** A loss belongs to one test set and one way of cutting text into symbols. Letters and tokens give numbers that cannot be compared. [Perplexity](#/l/2-language-models/perplexity) has the same limit.
- **Test for copies.** Our one-letter model copied 11 of 2,000 names, and the three-letter one 13%. If the training data is private, samples can leak it. More context means more copying, so measure it.
- **Fix the seed in tests, not in the product.** Seeded sampling makes a test repeatable. The same seed for every user gives everyone the same name.

### Harder exercises

1. Blend two tables: `0.7 * two_back + 0.3 * one_back`. Find the share that gives the lowest held-out loss. The textbook calls this interpolation.
2. Train on your own list in the Play box and score a name from ours. Which pairs cost most?
3. Count backwards: which letter comes *before* each letter? Compare the loss on `TRAIN` with the forward model.

### Interview questions

**What is a bigram model, and how is it trained?**
It predicts the next symbol from the last one only. Training is one pass of counting, then each row is divided by its total. That is the maximum likelihood answer, so no search is needed.

**What does a language model's loss mean, and what should it be at the start?**
The average of `-log` of the probability given to the token that really came. A model that knows nothing gives `log(vocabulary size)`: 2.996 for our 20 symbols.

**Why not simply use longer contexts in the table?**
The number of possible rows grows by a factor of the vocabulary with each step back, and the data stays the same. In our test, three letters back followed a rule that one letter back could not see, and still had a worse held-out loss: 2.326 against 2.012.

**Counting and gradient descent give the same table. Why learn the second one?**
Counting solves only a table. Descent works for any model whose loss has a slope. The slope at the output stays `p - y`.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

How do you train a bigram model, and how do you write with it?

<div slot="answer">

Put an end mark around each text, count which symbol follows which, and divide each row by its total. To write: start on the mark, draw from the row of the last symbol, move to the drawn one, and stop when the mark is drawn.

</div>
</recall-q>
<recall-q id="r2">

A new language model with 20 possible symbols has a loss of 2.996. What does that tell you?

<div slot="answer">

It knows nothing: 2.996 is `log(20)`, the loss of giving every symbol 1/20. Our table reached 1.967 on its own names and 2.012 on new ones.

</div>
</recall-q>
<recall-q id="r3">

Why did the bigram model break the vowel rule, and what did looking further back cost?

<div slot="answer">

A consonant stands between two vowels, so with one letter of context the first vowel is out of sight. 40% of its names broke the rule. Three letters back broke it never, but the table had 677 thin rows and a worse loss on new names (2.326).

</div>
</recall-q>
</recall-set>

Next: [embeddings from scratch](#/l/2-language-models/embeddings-from-scratch), where a row of a table stops being counts and becomes a position.

## Resources

<res-list ids="karpathy-makemore-1-counting,karpathy-makemore-repo,jurafsky-martin-ngram-chapter"></res-list>
