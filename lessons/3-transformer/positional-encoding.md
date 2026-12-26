---
id: 3-transformer/positional-encoding
title: Position 1: why order is invisible, and sinusoidal and learned positions
build: Shuffle the words and get the same output six times. Then give every position a clock hand, add it to the word, and build a head that finds the word before it.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["dot-product", "softmax", "numpy-matmul"]
widget: positional-encoding
sources:
  - Vaswani et al., Attention Is All You Need, section 3.5 | https://arxiv.org/abs/1706.03762 | 2017
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
  - GPT-2 configuration file | https://huggingface.co/openai-community/gpt2/blob/main/config.json | opened 2026-12-26
  - Kazemnejad et al., The Impact of Positional Encoding on Length Generalization in Transformers | https://arxiv.org/abs/2305.19466 | 2023
---

`The dog bites the man` and `the man bites the dog` contain the same words. You know at once who needs a doctor. The attention head you built does not.

[A head](#/l/3-transformer/self-attention) scores each word by what it *is*, and then adds things up. A sum does not know in which order its parts came. So the position of a word must be put into its numbers. In this lesson you do that, with a small clock.

### What runs on this page

- **The same four words, the same invented numbers and the same three matrices** as in [Attention](#/l/3-transformer/attention-the-idea) and [Self-attention](#/l/3-transformer/self-attention). No model runs. One exercise in Go deeper trains 16 numbers, starting from random ones.
- **All code is plain Python, and every result in the text was printed by it.** The author ran every cell in terminal Python, not in the browser.

## Predict

Here is the head from [Self-attention](#/l/3-transformer/self-attention) at work. In `the tired cat slept`, the last word collects `[3.24, 0.16]`: "a thing did it".

Now shuffle the first three words and leave `slept` at the end: `tired the cat slept`, `cat the tired slept`, and so on. There are six orders.

<predict-q id="p-orders" kind="number" answer="1">

How many *different* results does `slept` collect over the six orders?

<div slot="reveal">

**One.** `[3.24, 0.16]`, six times. The score of `cat` is 3 wherever the cat stands, so its share is 0.81 wherever it stands, and the sum is the same.

For the last word, a sentence is a bag of words. You will check this in Step 1.

</div>
</predict-q>

## Play

Swap the words before `slept` and watch what it collects.

1. Choose **No positions** and swap a few times. What changes in the shares, and what never changes?
2. Choose **With positions**. Now each word has a clock hand, and the head looks for the word just before. Swap again.
3. Can you make `slept` collect "a description" and nothing else?

<order-board id="oboard"></order-board>

The player follows your order of words.

<flow-player flow="position-hands" input-from="#oboard" title="How slept finds the word before it"></flow-player>

## The idea

### Give each position its own numbers

We need a small list of numbers for position 0, another for position 1, and so on. Then we **add** it to the vector of the word that stands there:

```
what the head reads  =  vector of the word  +  vector of its position
```

That is the whole of [[positional encoding|positional-encoding]]. The head itself does not change. What makes a good list?

### Not the count, but a clock

The obvious choice is the count itself: 0, 1, 2, 3. It grows without end, and in Break it you will see how it ruins a head. We want numbers that stay small and still differ.

A clock does that. Its hand moves on with every word and never leaves the face. Take a hand of length 1 that starts at 12. Write down where its tip is: how far **right** of the middle, and how far **up**.

Our first clock takes a quarter turn per word:

| Position | hand points | [right, up] |
|---|---|---|
| 0 | up | `[0, 1]` |
| 1 | right | `[1, 0]` |
| 2 | down | `[0, −1]` |
| 3 | left | `[−1, 0]` |

For any other angle the two numbers have names that you may have met at school. **sin**(angle) is how far right the tip is, and **cos**(angle) is how far up. That is all we need of trigonometry. An angle is measured by the way the tip travels: a full turn is 2π = 6.28.

### Two hands meet

Take the [dot product](#/l/1-neural-networks/vectors-and-dot-products) of two hands. Same direction: `[0, 1] · [0, 1]` = 1. A right angle: 0. Opposite: −1. So the dot product of two hands says **how close the two positions are on the clock**. A score that knows about places, from the same arithmetic as before.

<predict-q id="i-hands" kind="number" answer="-1">

Position 1 is `[1, 0]` and position 3 is `[−1, 0]`. What is their dot product?

<div slot="reveal">

**−1.** 1 × (−1) + 0 × 0. The hands point in opposite directions: two quarter turns apart.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 214" role="img" aria-label="Four clock faces for positions 0 to 3. The hand points up, right, down and left. Below each one: right and up as two numbers.">
  <text x="14" y="30" font-size="20">one quarter turn per word</text>
  <circle class="ink" cx="60" cy="94" r="38"/><path class="ink hl" d="M60 94 L60 60"/>
  <circle class="ink" cx="164" cy="94" r="38"/><path class="ink hl" d="M164 94 L198 94"/>
  <circle class="ink" cx="268" cy="94" r="38"/><path class="ink hl" d="M268 94 L268 128"/>
  <circle class="ink" cx="372" cy="94" r="38"/><path class="ink hl" d="M372 94 L338 94"/>
  <text x="60" y="160" font-size="18" text-anchor="middle">[0, 1]</text>
  <text x="164" y="160" font-size="18" text-anchor="middle">[1, 0]</text>
  <text x="268" y="160" font-size="18" text-anchor="middle">[0, −1]</text>
  <text x="372" y="160" font-size="18" text-anchor="middle">[−1, 0]</text>
  <text x="14" y="200" font-size="18" class="soft">[how far right, how far up] = [sin, cos]</text>
</svg>
</figure>

## Code along

Four steps. Already loaded from the last lessons: `X`, `WORDS`, `WQ`, `WK`, `WV`, `head`, `show` and `rounded`.

### Step 1: six orders, one result

`permutations(range(3))` gives every order of the first three words. `slept` is word 3 and stays last.

<py-cell id="s1-shuffle" title="Step 1 · shuffle the sentence" uses="attention">
<script type="text/x-python" data-part="starter">
from itertools import permutations

def last_collects(order):
    """Put the words in this order, run the head, return what the LAST word collects."""
    text = [____ for i in order]
    shares, out = head(text, WQ, WK, WV)
    return rounded([____])[0]

for first in permutations(range(3)):
    order = (*first, 3)                          # slept stays at the end
    print(" ".join(WORDS[i] for i in order), last_collects(order))
</script>
<script type="text/x-python" data-part="solution">
from itertools import permutations

def last_collects(order):
    """Put the words in this order, run the head, return what the LAST word collects."""
    text = [X[i] for i in order]
    shares, out = head(text, WQ, WK, WV)
    return rounded([out[-1]])[0]

for first in permutations(range(3)):
    order = (*first, 3)                          # slept stays at the end
    print(" ".join(WORDS[i] for i in order), last_collects(order))
</script>
<script type="text/x-python" data-part="check">
_a = last_collects((0, 1, 2, 3))
assert len(_a) == 2, f"You returned {len(_a)} numbers. What a word collects has two. The shares have one per word: use out."
assert _a == [3.24, 0.16], f"slept should collect [3.24, 0.16] in the normal order. Yours: {_a}. Take the last row, out[-1]."
_b = last_collects((0, 2, 3, 1))
assert _b == [3.91, 0.01], f"In the order the, cat, slept, tired the last word is tired. It can see the cat now and collects [3.91, 0.01]. Yours: {_b}. Does your text follow the order? X[i]."
</script>
<div data-hint><code>order</code> holds word numbers. The vector of word i is <code>X[i]</code>.</div>
<div data-hint><code>X[i]</code> and <code>out[-1]</code></div>
</py-cell>

Six lines, one result. No matrix can repair this, because the order never enters the calculation.

### Step 2: add a hand to every word

Our word vectors have three numbers. We give each two more places, which the words leave at 0. `X5` holds them: `cat` is `[2, 1, 0, 0, 0]`. The position goes into the free places.

<py-cell id="s2-add" title="Step 2 · word plus position" uses="attention,positions">
<script type="text/x-python" data-part="starter">
def hand(p):
    """The clock hand at position p, a quarter turn per word: [how far right, how far up]."""
    angle = p * FULL_TURN / 4
    return [____, ____]

def add_positions(words, rows):
    """Every word vector plus the row of its position, number by number."""
    return [____ for word, row in zip(words, rows)]

rows = [[0, 0, 0] + hand(p) for p in range(4)]
show("words with positions", add_positions(X5, rows))
</script>
<script type="text/x-python" data-part="solution">
def hand(p):
    """The clock hand at position p, a quarter turn per word: [how far right, how far up]."""
    angle = p * FULL_TURN / 4
    return [math.sin(angle), math.cos(angle)]

def add_positions(words, rows):
    """Every word vector plus the row of its position, number by number."""
    return [[x + r for x, r in zip(word, row)] for word, row in zip(words, rows)]

rows = [[0, 0, 0] + hand(p) for p in range(4)]
show("words with positions", add_positions(X5, rows))
</script>
<script type="text/x-python" data-part="check">
assert rounded([hand(0)]) != [[1, 0]], "At position 0 the hand should point up: [0, 1]. Yours points right. First how far right (sin), then how far up (cos)."
assert rounded([hand(1), hand(2)]) == [[1, 0], [0, -1]], f"hand(1) should be [1, 0] and hand(2) [0, -1]. Yours: {rounded([hand(1), hand(2)])}."
_p = add_positions([[2, 1]], [[10, 20]])
assert _p != [[2, 1, 10, 20]], "You glued the lists together. Add number by number: [x + r for x, r in zip(word, row)]."
assert _p == [[12, 21]], f"add_positions([[2, 1]], [[10, 20]]) should be [[12, 21]]. Yours: {_p}."
</script>
<div data-hint><code>math.sin(angle)</code> is how far right, <code>math.cos(angle)</code> is how far up.</div>
<div data-hint><code>[x + r for x, r in zip(word, row)]</code></div>
</py-cell>

`the` was `[0, 0, 0]`, a word with nothing to say. Now it says at least "I am the first".

### Step 3: a head that looks one back

Now a head can ask for a *place*. The key of each word is its own hand. The query should be the hand of the position **before**. How does `slept` get that hand, if it only has its own?

It turns its hand a quarter back. A quarter back makes *up* out of *right*. In numbers: `[right, up]` becomes `[−up, right]`. Check it with `slept`: `[−1, 0]` becomes `[0, −1]`, the hand of `cat`.

That is a small matrix, so it fits into `W_Q`. We also make the query 5 times longer, so that the best score clearly wins.

<py-cell id="s3-back" title="Step 3 · find the word before" uses="attention,positions">
<script type="text/x-python" data-part="starter">
#            three word numbers | right  up
WQ_BACK = [[0, 0, 0,               0,   -5],         # new right = -5 × up
           ____]                                     # new up    =  5 × right
WK_HAND = [[0, 0, 0, 1, 0], [0, 0, 0, 0, 1]]         # key: my own hand
rows = [[0, 0, 0] + quarter_hand(p) for p in range(4)]

for order in ((0, 1, 2, 3), (0, 2, 1, 3), (2, 1, 0, 3)):
    text = add_positions([X5[i] for i in order], rows)
    shares, out = head(text, WQ_BACK, WK_HAND, WV5)
    print(" ".join(WORDS[i] for i in order), rounded([shares[3]], 3)[0], rounded([out[3]])[0])
</script>
<script type="text/x-python" data-part="solution">
#            three word numbers | right  up
WQ_BACK = [[0, 0, 0,               0,   -5],         # new right = -5 × up
           [0, 0, 0,               5,    0]]         # new up    =  5 × right
WK_HAND = [[0, 0, 0, 1, 0], [0, 0, 0, 0, 1]]         # key: my own hand
rows = [[0, 0, 0] + quarter_hand(p) for p in range(4)]

for order in ((0, 1, 2, 3), (0, 2, 1, 3), (2, 1, 0, 3)):
    text = add_positions([X5[i] for i in order], rows)
    shares, out = head(text, WQ_BACK, WK_HAND, WV5)
    print(" ".join(WORDS[i] for i in order), rounded([shares[3]], 3)[0], rounded([out[3]])[0])
</script>
<script type="text/x-python" data-part="check">
assert len(WQ_BACK) == 2 and len(WQ_BACK[1]) == 5, "The second row needs five numbers: three zeros for the word, then right and up."
_s, _o = head(add_positions(X5, rows), WQ_BACK, WK_HAND, WV5)
assert _s[3][0] < 0.9, "slept looks at the first word. The turn goes the wrong way: the new up is PLUS 5 × right."
assert _s[2][1] > 0.9 and _s[3][2] > 0.9, f"slept gives cat a share of {_s[3][2]:.2f}, and cat gives tired {_s[2][1]:.2f}. Both should be 0.987. The 5 belongs under 'right'."
</script>
<div data-hint>Five numbers. The word part stays 0. Which of the last two places holds "right"?</div>
<div data-hint><code>[0, 0, 0, 5, 0]</code></div>
</py-cell>

Check the scores of `slept`. Its query is 5 × `[0, −1]`. The four hands give −5, 0, 5 and 0. Softmax makes 0.000, 0.007, **0.987** and 0.007 of it.

The word before always wins, whichever word it is. So `the tired cat slept` gives `[3.95, 0.03]`, and `the cat tired slept` gives `[0.03, 3.95]`. **Order has become visible.**

### Step 4: many clocks

One clock with a quarter turn is back at the start after four words. A wall clock has the same problem, and solves it with a slower second hand: minutes alone repeat, minutes and hours together do not.

*Attention Is All You Need* does this with many clocks, each slower than the one before. For vectors with d numbers there are d/2 clocks. Clock number i turns per word by

```
1 / 10000^(2i / d)          i = 0, 1, 2, …
```

With d = 4 there are two clocks. Clock 0 turns by 1, and clock 1 by 1/10000^(2/4) = 1/100. These are angles on the scale above, where a full turn is 6.28: a turn of 1 is about a sixth of the face, not a full turn.

<py-cell id="s4-table" title="Step 4 · the table from the paper" uses="attention,positions">
<script type="text/x-python" data-part="starter">
def position_rows(n, d, base=10000):
    """Row p holds, for each of the d/2 clocks: how far right, how far up."""
    rows = []
    for p in range(n):
        row = []
        for i in range(d // 2):
            angle = ____
            row += [math.sin(angle), math.cos(angle)]
        rows.append(row)
    return rows

table = position_rows(200, 4)
for p in range(4):
    print(p, rounded([table[p]], 3)[0])
for a, b in ((0, 1), (7, 8), (150, 151), (7, 9)):
    print(f"row {a} · row {b} = {dot(table[a], table[b]):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def position_rows(n, d, base=10000):
    """Row p holds, for each of the d/2 clocks: how far right, how far up."""
    rows = []
    for p in range(n):
        row = []
        for i in range(d // 2):
            angle = p / base ** (2 * i / d)
            row += [math.sin(angle), math.cos(angle)]
        rows.append(row)
    return rows

table = position_rows(200, 4)
for p in range(4):
    print(p, rounded([table[p]], 3)[0])
for a, b in ((0, 1), (7, 8), (150, 151), (7, 9)):
    print(f"row {a} · row {b} = {dot(table[a], table[b]):.2f}")
</script>
<script type="text/x-python" data-part="check">
_t = position_rows(3, 4)
assert rounded([_t[0]]) == [[0, 1, 0, 1]], f"At position 0 every hand points up: [0, 1, 0, 1]. Yours: {rounded([_t[0]])[0]}. The angle grows with p."
assert abs(_t[1][2] - 0.1) > 0.01, "The second clock is ten times too fast. The power is 2 * i / d, with the 2."
assert abs(_t[1][2] - 0.01) < 1e-4, f"At position 1 the second clock should have turned by 0.01. Your third number is {_t[1][2]:.4f}. The speed is 1 / base ** (2 * i / d)."
assert abs(_t[2][0] - 0.909) < 0.001, "The angle at position 2 is twice the angle at position 1."
</script>
<div data-hint>The angle is the position times the speed of clock i.</div>
<div data-hint><code>p / base ** (2 * i / d)</code></div>
</py-cell>

Row 1 is `[0.841, 0.54, 0.01, 1]`. The first clock moved a lot, the second hardly at all.

And look at the products. One word apart gives 1.54 at the start, in the middle and at place 150. Two apart gives 0.58. The product of two rows depends only on the **distance**. Keep that in mind: the next lesson is built on it.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="Crossed out: position 3 is the number 3. Right: position 3 is a hand on each of many clocks, fast ones and slow ones.">
  <text x="16" y="36" font-size="20">position 3 = 3</text>
  <path class="ink no" d="M10 31 L150 24"/>
  <text x="16" y="82" font-size="20">position 3 = many hands</text>
  <path class="ink hl" d="M14 91 Q120 98 226 89"/>
  <text x="16" y="128" font-size="18" class="soft">fast: which neighbour</text>
  <text x="16" y="160" font-size="18" class="soft">slow: which part of the text</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: just use the count.** "Clocks are too clever. The position of `slept` is 3, so write a 3." Each word gets its position as one extra number in query and key. The words' own scores for `slept` are 0, 0, 3, 1, as before.

<predict-q id="b1-p" kind="choice">

The position part of the score is 3 × position. Whom does `slept` look at most now?

- `cat`, which still has the best word score
- <span data-correct>Itself</span>
- `the`

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · positions 0, 1, 2, 3" uses="attention,positions">
<script type="text/x-python" data-part="starter">
word_scores = [0, 0, 3, 1]
count = [3 * p for p in range(4)]                                       # my position × your position
clock = [dot(quarter_hand(3), quarter_hand(p)) for p in range(4)]       # my hand · your hand
for name, part in (("no position", [0] * 4), ("count", count), ("clock", clock)):
    scores = [w + p for w, p in zip(word_scores, part)]
    print(f"{name:12} position part {part}  scores {scores}  shares {rounded([softmax(scores)])[0]}")
</script>
</py-cell>

<div slot="why">

**Itself, with 0.73.** The count adds 0, 3, 6 and 9. The scores become 0, 3, 9 and 10, so the last word beats the cat. A larger position always gives a larger product: whoever is late wins, whatever it means.

This is a text of four words. At position 1,000 the position part would be a million, against 3 for the cat.

A hand of length 1 adds at most 1 and at least −1. The cat keeps 0.70, and position is one voice among others. Numbers that stay small are the first reason for the clock.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a longer text.** The head from Step 3 worked with one clock. Now the text has 8 words, at the positions 0 to 7. The last word looks for the word before it, at position 6.

<predict-q id="b2-p" kind="choice">

What share does position 6 get, with one clock that takes a quarter turn per word?

- 0.99, as before
- <span data-correct>About half</span>
- Almost nothing

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one clock, then two" uses="attention,positions">
<script type="text/x-python" data-part="starter">
def look_one_back(n, clocks):
    """The last of n words asks for the hands of the position before it. Returns its shares."""
    hands = [[f(p * speed) for speed in clocks for f in (math.sin, math.cos)] for p in range(n)]
    return softmax([5 * dot(hands[n - 2], h) for h in hands])

quarter = FULL_TURN / 4
print("one clock: ", rounded([look_one_back(8, [quarter])])[0])
print("two clocks:", rounded([look_one_back(8, [quarter, quarter / 4])])[0])
</script>
</py-cell>

<div slot="why">

**0.49, and position 2 gets the other 0.49.** After four words the hand is where it was. The positions 2 and 6 have the same numbers, so no head can tell them apart.

A second clock at a quarter of the speed separates them: 0.98. The fast clock says "which one of the neighbours", the slow one says "which part of the text". That is why the paper uses many clocks, from 6.28 words per turn up to nearly 62,832.

Software has the same bug: a counter that wraps around. A ring buffer with 4 slots cannot tell entry 2 from entry 6 either.

</div>
</break-it>

## In real models

**The paper adds, in the same places.** We gave positions two free places, so that you can see both parts. *Attention Is All You Need* has no free places: "The positional encodings have the same dimension d_model as the embeddings, so that the two can be summed." Word and position then share every number, and training has to find matrices that can still use both.

**Clocks or a learned table?** The other choice is simpler to say: a table with one row of numbers per position, all random at first, and trained like any other parameter. That is a [[learned position table|learned-positions]]. The paper tried both and reports "nearly identical results": 25.8 with clocks and 25.7 with a learned table, in BLEU, a score for translations where higher is better. It chose the clocks because they "may allow the model to extrapolate to sequence lengths longer than the ones encountered during training". Note the *may*.

**GPT-2 took the learned table.** In nanoGPT, which can load GPT-2, the whole idea is this:

```python
pos = torch.arange(0, t, dtype=torch.long, device=device) # shape (t)
tok_emb = self.transformer.wte(idx) # token embeddings of shape (b, t, n_embd)
pos_emb = self.transformer.wpe(pos) # position embeddings of shape (t, n_embd)
x = self.transformer.drop(tok_emb + pos_emb)
```

`wpe` has one row for each of 1,024 positions, with 768 numbers each: 786,432 parameters. There is no row 1,024. A longer text stops at an `assert`: "Cannot forward sequence of length …, block size is only 1024". With a learned table the longest text is fixed on the day of training.

**What came after.** Many current open models neither add clocks nor learn a table. They turn the queries and keys instead. That is [Position 2: RoPE](#/l/3-transformer/rope).

<figure class="hand-note">
<svg viewBox="0 0 440 186" role="img" aria-label="Clocks: computed, any position has a row. Learned table: trained, and it ends at its last row.">
  <text x="14" y="36" font-size="21">clocks: computed</text>
  <text x="222" y="36" font-size="18" class="soft">every position has a row</text>
  <text x="14" y="76" font-size="21">table: learned</text>
  <text x="222" y="76" font-size="18" class="soft">ends at its last row</text>
  <path class="ink hl" d="M220 85 Q300 91 380 83"/>
  <text x="14" y="128" font-size="19">a row exists  ≠  the model learned to use it</text>
  <text x="14" y="164" font-size="17" class="soft">both are added to the word, once, at the start</text>
</svg>
</figure>

**What to do with this as an engineer**

1. Ask of any model: which positions, and up to which length was it *trained*? A program that accepts a longer text proves nothing about quality. Look in that model's own configuration file or report, not in a lesson: GPT-2's configuration file, for example, gives its 1,024 positions.
2. When you cut, pad or join texts, look at the position numbers that go in. They are an input like the tokens, and nothing crashes when they are wrong.
3. Test it: swap two words of the input. If the output of the last word is exactly the same, positions are not arriving.

## Go deeper

### Why a matrix can turn a hand

In Step 3 a matrix made "the hand one back" out of "my hand". For a quarter turn it was easy to see. It works for every angle, and that is the reason the paper gives for its choice.

Think of a hand `[r, u]` as r steps right plus u steps up. Now turn the page clockwise by some angle. Let s and c be sin and cos of that angle.

- One step *up* was a hand at 12. After the turn its tip is at `[s, c]`.
- One step *right* was a hand at 3, a quarter further. After the turn it is at `[c, −s]`.

So the turned hand is r times `[c, −s]` plus u times `[s, c]`:

```
new right  =   c · r + s · u
new up     =  −s · r + c · u
```

The numbers c and s depend on the angle only, not on where the hand was. So one fixed matrix moves *every* position on by the same distance. With several clocks each pair gets its own c and s. The paper: "for any fixed offset k, PE(pos+k) can be represented as a linear function of PE(pos)". They write that they "hypothesized it would allow the model to easily learn to attend by relative positions".

Check with numbers. Position 1 of the paper's first clock is `[0.841, 0.540]`. One step on uses s = 0.841 and c = 0.540: new right = 0.540 × 0.841 + 0.841 × 0.540 = 0.909. That is the first number of row 2.

### Why the product knows only the distance

The dot product of two hands of length 1 is the cos of the angle between them. Hands at positions a and b of a clock with speed w are (a − b) · w apart. Over all clocks:

```
row a · row b  =  cos((a − b) · w₀)  +  cos((a − b) · w₁)  +  …
```

Neither a nor b is left alone, only a − b. For d = 4 and one word apart: cos(1) + cos(0.01) = 0.54 + 1.00 = 1.54, as printed in Step 4.

But this holds for position times position. The model reads the *sum* of word and position. Where both share all places, the product has four parts:

```
(word + pos) · (word′ + pos′)  =  word·word′ + word·pos′ + pos·word′ + pos·pos′
```

(Between the two vectors stand W_Q and W_K, which can weaken or strengthen each part.) The two parts in the middle mix a meaning with an absolute place. So the score as a whole still depends on where in the text the pair stands. Getting rid of that is the starting point of the next lesson.

### A learned table, and its empty rows

Now learn a table instead of computing it. The task is the one from Step 3: words 1, 2 and 3 should look at the word before them. The table has six rows, but the training texts have only four words. The table and a 2 × 2 query matrix start random, 16 numbers, and are [nudged](#/l/1-neural-networks/derivatives-by-nudging) downhill. The key is the row itself.

<py-cell id="d1-learned" title="Exercise · train a position table" uses="attention,positions">
<script type="text/x-python" data-part="starter">
def before_shares(table, wq, t):
    """Word t asks with its position row. The keys are the rows of the words 0..t."""
    query = [dot(row, table[t]) for row in wq]
    return softmax([dot(query, table[j]) for j in range(t + 1)])

def miss(table, wq):
    """For the words 1, 2 and 3: how far is the share of the word before from 1? Squared, averaged."""
    return sum((1 - ____) ** 2 for t in (1, 2, 3)) / 3

def learn(seed, steps=150, rate=2.0, eps=1e-4):
    rng = new_rng(seed)
    table, wq = random_matrix(6, 2, rng), random_matrix(2, 2, rng)
    start = [row[:] for row in table]
    cells = [(row, j) for M in (table, wq) for row in M for j in range(2)]       # 16 numbers
    for _ in range(steps):
        base, slopes = miss(table, wq), []
        for row, j in cells:
            row[j] += eps
            slopes.append((miss(table, wq) - base) / eps)
            row[j] -= eps
        for (row, j), slope in zip(cells, slopes):
            row[j] -= rate * slope
    moved = [____ for a, b in zip(start, table)]                                 # one number per row
    return table, wq, moved

for seed in (1, 2, 3):
    table, wq, moved = learn(seed)
    print(f"seed {seed}: rows moved by", rounded([moved])[0])
    print("  share of the word before, for the words 1 to 5:", [round(before_shares(table, wq, t)[t - 1], 2) for t in range(1, 6)])
</script>
<script type="text/x-python" data-part="solution">
def before_shares(table, wq, t):
    """Word t asks with its position row. The keys are the rows of the words 0..t."""
    query = [dot(row, table[t]) for row in wq]
    return softmax([dot(query, table[j]) for j in range(t + 1)])

def miss(table, wq):
    """For the words 1, 2 and 3: how far is the share of the word before from 1? Squared, averaged."""
    return sum((1 - before_shares(table, wq, t)[t - 1]) ** 2 for t in (1, 2, 3)) / 3

def learn(seed, steps=150, rate=2.0, eps=1e-4):
    rng = new_rng(seed)
    table, wq = random_matrix(6, 2, rng), random_matrix(2, 2, rng)
    start = [row[:] for row in table]
    cells = [(row, j) for M in (table, wq) for row in M for j in range(2)]       # 16 numbers
    for _ in range(steps):
        base, slopes = miss(table, wq), []
        for row, j in cells:
            row[j] += eps
            slopes.append((miss(table, wq) - base) / eps)
            row[j] -= eps
        for (row, j), slope in zip(cells, slopes):
            row[j] -= rate * slope
    moved = [math.dist(a, b) for a, b in zip(start, table)]                      # one number per row
    return table, wq, moved

for seed in (1, 2, 3):
    table, wq, moved = learn(seed)
    print(f"seed {seed}: rows moved by", rounded([moved])[0])
    print("  share of the word before, for the words 1 to 5:", [round(before_shares(table, wq, t)[t - 1], 2) for t in range(1, 6)])
</script>
<script type="text/x-python" data-part="check">
_m = miss([[p, 0] for p in range(6)], [[1, 0], [0, 1]])
assert abs(_m - 0.740) < 0.001, f"For a table with the rows [0, 0], [1, 0], [2, 0], … and a query matrix that changes nothing, miss should be 0.740. Yours is {_m:.3f}. The word before t has the number t - 1."
assert len(moved) == 6 and all(isinstance(m, float) for m in moved), "moved needs one distance per row: math.dist(a, b)."
assert miss(table, wq) < 0.01, f"The miss ended at {miss(table, wq):.3f}. It should be close to 0."
assert moved[4:] == [0, 0] and moved[0] > 0, f"The rows 0 to 3 should have moved, and the rows 4 and 5 not at all. Yours: {rounded([moved])[0]}."
</script>
<div data-hint><code>before_shares(table, wq, t)</code> is a list with one share per word. You want the one at place t − 1.</div>
<div data-hint><code>math.dist(a, b)</code> is the distance between two points.</div>
</py-cell>

The words 1 to 3 give the word before them 0.99 or 1.0, with every seed. So a learned table can do what the clocks do, and nobody told it about clocks.

The words 4 and 5 get 0.31 and 0.01 with seed 1, 0.57 and 0.03 with seed 2, 0.02 and 0.04 with seed 3. Their rows moved by exactly **0**. No training text was long enough to reach them, so they got no slope and are still the random numbers from the start. There is no crash and no warning.

In production this looks like a model that gets worse near its maximum length: few training texts were that long, so the late rows had little practice, or none. "Most texts were shorter" does not mean "all". The early rows, which nearly every text reaches, had plenty. This lesson has no number for how much practice is enough. For our toy we can prove which rows got none. For a real model, measure quality at several lengths.

### The mask lets some order through

"Order is invisible" was tested on the *last* word, with *one* head. Look at the word `cat` instead. In `the tired cat` it can see `tired`. In `the cat tired` it cannot, because `tired` comes later. So [the mask](#/l/3-transformer/attention-the-idea) already tells `cat` something about order. A second layer can pass it on to `slept`.

To stack layers, what a word collected is added to its own vector. That is the coming lesson on [residual connections](#/l/3-transformer/residuals-and-layernorm). There are no positions in this cell.

<py-cell id="d2-two" title="Exercise · two layers, no positions" uses="attention,positions">
<script type="text/x-python" data-part="starter">
def layer(X):
    """One head. What it collects, [a thing, a description], is added to the word's own [thing, alive, describes]."""
    _, out = head(X, WQ, WK, WV)
    return [____ for x, (thing, description) in zip(X, out)]

for order in ((0, 1, 2, 3), (0, 2, 1, 3)):
    once = layer([X[i] for i in order])
    twice = ____
    print(" ".join(WORDS[i] for i in order))
    print("   slept after one layer: ", rounded([once[3]])[0])
    print("   slept after two layers:", rounded([twice[3]])[0])
</script>
<script type="text/x-python" data-part="solution">
def layer(X):
    """One head. What it collects, [a thing, a description], is added to the word's own [thing, alive, describes]."""
    _, out = head(X, WQ, WK, WV)
    return [[x[0] + thing, x[1], x[2] + description] for x, (thing, description) in zip(X, out)]

for order in ((0, 1, 2, 3), (0, 2, 1, 3)):
    once = layer([X[i] for i in order])
    twice = layer(once)
    print(" ".join(WORDS[i] for i in order))
    print("   slept after one layer: ", rounded([once[3]])[0])
    print("   slept after two layers:", rounded([twice[3]])[0])
</script>
<script type="text/x-python" data-part="check">
_l = layer(X)
assert len(_l[3]) == 3, "Each word must keep three numbers, or the next layer cannot read it."
assert rounded([_l[3]]) == [[3.24, 1, 0.16]], f"slept should be [3.24, 1, 0.16] after one layer: its own [0, 1, 0] plus [3.24, 0.16] in the first and last place. Yours: {rounded([_l[3]])[0]}."
assert rounded([twice[3]]) == [[4.41, 1, 0.75]], f"The second layer reads the result of the first: layer(once). Yours ends at {rounded([twice[3]])[0]}, expected [4.41, 1, 0.75]."
</script>
<div data-hint>"A thing" goes to the first number, "a description" to the third. The middle one stays.</div>
<div data-hint><code>[x[0] + thing, x[1], x[2] + description]</code> and <code>layer(once)</code></div>
</py-cell>

After one layer `slept` is the same in both orders. After two it is not: `the tired cat slept` ends at `[3.25, 1, 8.16]`, and `the cat tired slept` at `[4.41, 1, 0.75]`.

So a GPT without any positions is not completely blind to order. In 2023 a study compared the common ways of giving positions with giving none, in models with a mask. It reports that "NoPE", no positional encoding, "outperforms other explicit positional encoding methods" at generalising to longer texts, on its reasoning and mathematical tasks. That is one study on such tasks, and not a reason to remove positions from your model. But it tells you what to answer when somebody says "without positions a GPT is a bag of words". One layer: yes, for the last word. Several layers with a mask: no.

A model *without* a mask, one that only reads, has no such leak. There every word sees the same bag, in every layer, so without positions it can never notice the order.

### Trade-offs

| | Clocks (sinusoidal) | Learned table | Count |
|---|---|---|---|
| Parameters | 0 | positions × width | 0 |
| Row for an unseen position | exists | does not exist, or is untrained | exists, too large |
| Good quality at unseen lengths | not guaranteed | no | no |
| Score by distance only | the position part alone | not built in | no |
| Where it enters | added once, at the start | added once, at the start | |

The third line matters most in practice. Clocks give every position a sensible row. Whether the *layers* do something sensible with it at lengths they never saw is another question, and the answer is measured, not assumed.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Swapping two words changes nothing at the last word | Positions are never added | Swap two inputs and compare the outputs |
| Good for one text, worse when texts are padded on the left to equal length | Positions count the padding | Print the position numbers. The first real token should have 0 |
| Fine in training, nonsense after the first generated token | With kept results, each new token gets position 0 again | Print the position of token 10. It must be 9, not 0 |
| Crash or index error at one exact length | The learned table has ended | Compare the length with the number of rows |
| The words drown, all shares look like a pattern of places | Position numbers are much larger than the word numbers | Compare the length of both vectors |
| Loaded weights work badly | sin and cos stand in another order than in training | Compare row 1 with the original program |

### Harder exercises

1. Change `WQ_BACK` so that a word looks **two** back. (Two quarter turns make `[right, up]` into `[−right, −up]`.) What does the word at position 1 do?
2. The paper's first clock turns by 1 per word. After how many words is it nearly where it started? (44 words are 7.003 turns.) Which clock tells position 0 from 44?
3. In `d1-learned`, make every fourth training step use a text of six words. Do the last rows move now?
4. Build the count version, but divide by the length of the text, so that all positions lie between 0 and 1. What does "one word back" mean in a text of 10 words, and in one of 1,000? (0.1 and 0.001: the same step is another number in each text.)

### Interview questions

**Why does a transformer need positional information?** Attention computes scores from the contents of the tokens and adds up values. Reordering the earlier tokens does not change the result for the last one, in a single layer. With no mask, that is true in every layer.

**Why sine and cosine, and not the index?** The index grows without bound and swamps the word part of the score. Sines and cosines stay between −1 and 1. A move by a fixed distance is the same matrix at every position. And many speeds together keep positions apart.

**Why both sine and cosine?** One of them alone is not unique: a hand slightly right of 12 and one slightly right of 6 are equally far right. Both together fix the direction. You also need both to turn a hand with a matrix.

**Sinusoidal or learned: which is better?** The original paper found nearly identical results. A learned table costs parameters and ends at its last row. Clocks exist for each position, but that does not mean the model works well beyond its training length.

**A model accepts 8,000 tokens but becomes unreliable after 4,000. What do you suspect?** That few or no training texts were longer. I would measure quality at several lengths, and check how positions are made and which numbers are really passed in.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

You shuffle the words before the last one. Why does one attention head give the last word the same result?

<div slot="answer">

The scores come from what the words are, not where they stand. Shares travel with their words, and a sum does not depend on the order of its parts.

</div>
</recall-q>
<recall-q id="r2">

Why are positions written as clock hands and not as 0, 1, 2, 3? And why more than one clock?

<div slot="answer">

A count grows and drowns the words: whoever is late wins. Hands stay between −1 and 1. One clock repeats after a full turn, so slower clocks are needed to keep far positions apart.

</div>
</recall-q>
<recall-q id="r3">

What happens with a learned position table when a text is longer than the training texts?

<div slot="answer">

Rows that no training text reached never moved from their random start. Beyond the last row there is nothing at all, and the program stops.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="vaswani-attention-2017,kazemnejad-positional-encoding-2023,karpathy-lets-build-gpt"></res-list>
