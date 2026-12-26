---
id: 1-neural-networks/vectors-and-dot-products
title: Vectors and dot products
build: The three things a model does with a vector, in plain Python. Add, scale and dot. Then one attention output for a four-word sentence, made of nothing else.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["vectors", "dot-product"]
widget: vectors-and-dot-products
sources:
  - 3Blue1Brown, Dot products and duality | https://www.3blue1brown.com/lessons/dot-products | 2016-08-24
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
  - Python documentation, zip | https://docs.python.org/3/library/functions.html#zip | opened 2026-12-26
---

A language model never compares two words. It compares two lists of numbers, with one multiplication loop. That loop is behind search by meaning, behind attention, and behind the choice of the next word.

You may have written the loop already, in [the embeddings lesson](#/l/0-start/embeddings-map) or in [semantic search](#/l/9-rag/semantic-search). This lesson is about what its answer *means*: why multiplying and adding measures agreement, and when the number misleads you.

You need no maths beyond multiplying, adding and a square root. Every symbol comes after the code it stands for.

### What runs on this page

- **All vectors here are invented by hand**, with two or three small numbers each, so that you can check them on paper. No model made them, and no model runs.
- **The arithmetic is real.** Every number in the text was printed by the code you will run.
- **One cell uses NumPy**, in Go deeper. The author's machine has no NumPy, so that cell was tried with a small imitation of the calls it makes, not with the real library. Everything else is plain Python and was run.

## Predict

The loop: multiply the numbers in matching positions, then add. So `[2, 1]` with `[3, 5]` gives `2×3 + 1×5 = 11`.

Think of the answer as "how much do these two agree".

<predict-q id="p-self" kind="choice">

Which list gets the highest score with `[2, 1]`?

- `[2, 1]`, the list itself
- <span data-correct>`[4, 0]`</span>
- `[0, 5]`

<div slot="reveal">

**`[4, 0]`, with 8.** The list itself gets `2×2 + 1×1 = 5`, and `[0, 5]` gets 5 as well.

So a list does not have to agree most with itself. The score mixes two things: how well the directions match, and how long the lists are. By the end of this page you can take them apart.

</div>
</predict-q>

## Play

Two lists of two numbers, drawn as arrows. The thick line on arrow *a* is the **shadow** of *b*: how far *b* reaches along *a*'s direction. Move the sliders, or drag a tip.

1. Press **Right angle**. What is the shadow now, and what is the score?
2. Press **Opposite**. What happens to the sign?
3. Press **Start again**. Set *a* to `[1, 0]`, then `[2, 0]`, then `[4, 0]`. The shadow stays. What does the score do?

<dot-board id="board"></dot-board>

The player gets to your score twice: once by multiplying, once by measuring.

<flow-player flow="dot-as-shadow" input-from="#board" title="One score, reached in two ways"></flow-player>

## The idea

### One list, three operations

A [[vector]] is a list of numbers with a fixed size. To an engineer it is a `list[float]` whose length is part of its type. A model does three things with it:

```python
def add(a, b):    return [x + y for x, y in zip(a, b)]      # combine two
def scale(k, a):  return [k * x for x in a]                 # make one stronger or weaker
def dot(a, b):    return sum(x * y for x, y in zip(a, b))   # compare two
```

The first two return a vector. The third returns one number. Drawn as arrows, *add* puts one arrow at the end of the other, *scale* stretches an arrow, and *dot* asks how much two arrows agree.

<catch-up id="vectors">

In this lesson: `[4, 3]` is an arrow 4 to the right and 3 up. Its length is √(16 + 9) = 5.

</catch-up>

### Why multiply-and-add means "agree"

Look at one position at a time. Two large numbers with the same sign add a lot. If one is 0, that position adds nothing. If the signs differ, it subtracts. The sum is a vote over all positions.

There is a picture that says the same. Let *a* be `[4, 3]` and *b* be `[2, 4]`. Shine a light straight down onto *a*. The shadow of *b* reaches 4 steps along it, and *a* is 5 long.

<figure class="hand-note">
<svg viewBox="0 0 440 236" role="img" aria-label="Arrow a is 5 long. Arrow b leaves the same point. Its shadow on a is 4 long. The dot product is 5 times 4, which is 20.">
  <path class="ink" d="M40 200 L300 200 M289 193 L302 200 L289 207"/>
  <text x="312" y="206" font-size="19">a, 5 long</text>
  <path class="ink" d="M40 200 L248 96 M234 96 L250 95 L241 108"/>
  <text x="258" y="94" font-size="19">b</text>
  <path class="ink" stroke-dasharray="5 6" d="M248 98 L248 196"/>
  <path class="ink hl" d="M40 210 L248 210"/>
  <text x="70" y="231" font-size="18">the shadow of b: 4</text>
  <text x="12" y="34" font-size="21">4×2 + 3×4 = 20</text>
  <text x="12" y="62" font-size="21">5 × 4 = 20</text>
  <text x="190" y="50" font-size="17" class="soft">the same number, always</text>
</svg>
</figure>

**The dot product is the length of one arrow times the shadow of the other on it.** 3Blue1Brown describes it this way: project one vector onto the line of the other, multiply "the length of this projection by the length of" the other, "and you have the dot product". [[Projection]] is the textbook word for the shadow. Go deeper shows why the two ways must agree.

<predict-q id="i-right" kind="number" answer="0">

*a* is `[4, 3]`. What is its dot product with `[-3, 4]`?

<div slot="reveal">

**0.** `4×(−3) + 3×4 = −12 + 12`. The arrows stand at a right angle, so there is no shadow. Zero means "nothing to do with each other". It does not mean "opposite": that gives a negative number.

</div>
</predict-q>

### How it looks in a paper

You now have the code, so the symbols are only short names for it.

| Written | Say | Code |
|---|---|---|
| **a** · **b** | a dot b | `dot(a, b)` |
| Σ aᵢbᵢ | the sum, over every position i, of aᵢ times bᵢ | `sum(a[i] * b[i] for i in range(len(a)))` |
| ‖**a**‖ | the length of a | `math.sqrt(dot(a, a))` |

`Σ` is a `for` loop that adds. The small `i` is the loop variable.

### A question and its answers

In a model one vector is often a *question* and the other a possible *answer*. In [[attention]], the part of a language model where a word looks at other words, the names are [[query]] and [[key]]. The query says what a word looks for. Each key says what another word offers. Their dot product is the score.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Attention with the three operations: dot gives a score for each word, softmax turns scores into shares, scale and add mix the values.">
  <text x="12" y="30" font-size="20">query · each key</text>
  <text x="200" y="30" font-size="16" class="soft">dot</text>
  <path class="ink" d="M50 40 L50 62 M43 54 L50 64 L57 54"/>
  <text x="12" y="90" font-size="20">scores: 0, -2, 5, 1</text>
  <path class="ink" d="M50 100 L50 122 M43 114 L50 124 L57 114"/>
  <text x="12" y="150" font-size="20">shares that add up to 1</text>
  <path class="ink" d="M50 160 L50 182 M43 174 L50 184 L57 174"/>
  <text x="12" y="210" font-size="20">one mixed vector</text>
  <text x="176" y="210" font-size="16" class="soft">scale, add</text>
  <path class="ink hl" d="M10 218 Q80 224 162 217"/>
</svg>
</figure>

You will build that now, for the sentence `the tired cat slept`. The word `slept` wants to know who slept.

## Code along

Four short steps. Replace each `____` and press **Run**.

Already loaded: `math`, the four `WORDS`, and invented numbers for each.

| Position | means | query of `slept` | key of `cat` |
|---|---|---|---|
| 0 | names a thing | 2 | 2 |
| 1 | is alive | 1 | 1 |
| 2 | describes | −1 | 0 |

So `slept` looks for a living thing, and prefers a word that is not a description. In a real model no position has a name. Training sets the numbers.

### Step 1: dot, and length from dot

If you have written these before, this is a warm-up of one minute.

<py-cell id="s1-dot" title="Step 1 · dot and length" uses="vec_ops">
<script type="text/x-python" data-part="starter">
def dot(a, b):
    total = 0
    for x, y in zip(a, b, strict=True):    # x and y sit in the same position
        total += ____
    return total

def length(a):
    return math.sqrt(____)                 # you can build this from dot

print(dot([4, 3], [2, 4]))
print(length([4, 3]))
</script>
<script type="text/x-python" data-part="solution">
def dot(a, b):
    total = 0
    for x, y in zip(a, b, strict=True):    # x and y sit in the same position
        total += x * y
    return total

def length(a):
    return math.sqrt(dot(a, a))            # you can build this from dot

print(dot([4, 3], [2, 4]))
print(length([4, 3]))
</script>
<script type="text/x-python" data-part="check">
_d = dot([4, 3], [2, 4])
assert _d != 13, "You got 13, which is 4 + 2 + 3 + 4. Matching numbers are multiplied: x * y."
assert _d == 20, f"dot([4, 3], [2, 4]) should be 4*2 + 3*4 = 20. You returned {_d!r}."
assert dot([4, 3], [-3, 4]) == 0, "Negative numbers count too: 4*(-3) + 3*4 = 0."
_l = length([4, 3])
assert abs(_l - math.sqrt(7)) > 1e-9, "You took the root of 4 + 3. Each number must be multiplied by itself first. A list dotted with itself does that."
assert abs(_l - 5) < 1e-9, f"length([4, 3]) should be the root of 16 + 9, which is 5. You returned {_l!r}."
assert abs(length([1, 2, 2]) - 3) < 1e-9, "It must work for three numbers too: length([1, 2, 2]) is 3."
</script>
<div data-hint>In the loop, multiply the pair: <code>x * y</code>.</div>
<div data-hint>The length is the root of the sum of squares. <code>dot(a, a)</code> multiplies every number by itself and adds.</div>
</py-cell>

A vector's dot product with itself is its length squared. Remember that one. It explains the Predict question.

### Step 2: the shadow

The dot product is `length of a × shadow of b`. You have the first two. Solve for the third.

<py-cell id="s2-shadow" title="Step 2 · how far does b reach along a?" uses="vec_ops" needs="s1-dot">
<script type="text/x-python" data-part="starter">
def shadow(b, a):
    """How far b reaches along the direction of a."""
    return ____

a = [4, 3]
for b in ([2, 4], [-3, 4], [-4, -3], [40, 30]):
    print(b, " shadow on a:", shadow(b, a), "  dot:", dot(a, b))
</script>
<script type="text/x-python" data-part="solution">
def shadow(b, a):
    """How far b reaches along the direction of a."""
    return dot(a, b) / length(a)

a = [4, 3]
for b in ([2, 4], [-3, 4], [-4, -3], [40, 30]):
    print(b, " shadow on a:", shadow(b, a), "  dot:", dot(a, b))
</script>
<script type="text/x-python" data-part="check">
_s = shadow([2, 4], [4, 3])
assert abs(_s - 20) > 1e-9, "That is the dot product itself. Divide it by the length of a."
assert abs(_s - 20 / math.sqrt(20)) > 1e-9, "You divided by the length of b. The shadow falls on a, so divide by the length of a."
assert abs(_s - 20 / (5 * math.sqrt(20))) > 1e-9, "You divided by both lengths. That is the cosine. The shadow divides by the length of a only."
assert abs(_s - 4) < 1e-9, f"shadow([2, 4], [4, 3]) should be 20 / 5 = 4. You returned {_s!r}."
assert abs(shadow([2, 4], [8, 6]) - 4) < 1e-9, "Doubling a must not change the shadow of b. Only a's direction counts."
</script>
<div data-hint>dot = length of a × shadow. So the shadow is the dot product divided by something.</div>
<div data-hint><code>dot(a, b) / length(a)</code></div>
</py-cell>

Read the four lines. A right angle gives 0. The opposite arrow gives −5. The last arrow points the same way as *a* and is ten times as long, and so is its shadow. Divide the shadow by *b*'s own length as well, and only direction is left. That is the [cosine](#/l/0-start/embeddings-map~length-then-cosine).

### Step 3: who does `slept` look at?

One query, four keys, one score each.

<py-cell id="s3-scores" title="Step 3 · one query against every key" uses="vec_ops" needs="s1-dot">
<script type="text/x-python" data-part="starter">
def scores(query, keys):
    return [____ for key in keys]

def best(names, numbers):
    return names[____]                   # the name at the position of the highest number

s = scores(QUERY, KEYS)
for word, key, score in zip(WORDS, KEYS, s):
    print(f"{word:6} key {key}  score {score}")
print("slept looks at:", best(WORDS, s))
</script>
<script type="text/x-python" data-part="solution">
def scores(query, keys):
    return [dot(query, key) for key in keys]

def best(names, numbers):
    return names[numbers.index(max(numbers))]      # the name at the position of the highest number

s = scores(QUERY, KEYS)
for word, key, score in zip(WORDS, KEYS, s):
    print(f"{word:6} key {key}  score {score}")
print("slept looks at:", best(WORDS, s))
</script>
<script type="text/x-python" data-part="check">
_s = scores(QUERY, KEYS)
assert _s != [0, 4, 5, 1], "The key itself was squared or a sign was lost. Use the query on one side and the key on the other: dot(query, key)."
assert _s == [0, -2, 5, 1], f"The four scores should be [0, -2, 5, 1]. Yours are {_s}. Each one is dot(query, key)."
assert scores([1, 0, 0], KEYS) == [0, 0, 2, 0], "scores must use the query it is given, not the global QUERY."
assert best(["x", "y"], [3, 1]) == "x", f"best(['x', 'y'], [3, 1]) should be 'x'. You returned {best(['x', 'y'], [3, 1])!r}. Find the position of the highest number, not the last one."
assert best(WORDS, _s) == "cat", f"The highest score is 5, at 'cat'. You returned {best(WORDS, _s)!r}."
</script>
<div data-hint><code>dot(query, key)</code> is one score.</div>
<div data-hint>A list can tell you where a value is: <code>numbers.index(max(numbers))</code>.</div>
</py-cell>

`cat` wins with 5. `tired` gets −2: it describes, and the query has a −1 there. `the` gets 0, because its key is all zeros.

### Step 4: mix what the words hand over

A score says where to look. Now something must be fetched. Each word has a third vector, its [[value]]: what it hands over when somebody looks at it. Here a value has two numbers, *animal* and *state*.

First the scores become shares that add up to 1. [Softmax](#/l/0-start/sampling) does that and is supplied: it raises e to each score (`math.exp`) and divides each result by their total. So a small lead counts a lot. Below, `cat` is 4 points ahead of the next word and takes 0.975. Then add up the values, each scaled by its share.

<py-cell id="s4-mix" title="Step 4 · one attention output" uses="vec_ops" needs="s1-dot,s3-scores">
<script type="text/x-python" data-part="starter">
def weighted_sum(weights, vectors):
    total = [0] * len(vectors[0])
    for w, v in zip(weights, vectors, strict=True):
        total = [____ for t, x in zip(total, v)]       # add w times this vector
    return total

shares = softmax(scores(QUERY, KEYS))
for word, share, value in zip(WORDS, shares, VALUES):
    print(f"{word:6} share {share:.3f}  value {value}")
print("slept receives:", [round(x, 2) for x in weighted_sum(shares, VALUES)])
</script>
<script type="text/x-python" data-part="solution">
def weighted_sum(weights, vectors):
    total = [0] * len(vectors[0])
    for w, v in zip(weights, vectors, strict=True):
        total = [t + w * x for t, x in zip(total, v)]  # add w times this vector
    return total

shares = softmax(scores(QUERY, KEYS))
for word, share, value in zip(WORDS, shares, VALUES):
    print(f"{word:6} share {share:.3f}  value {value}")
print("slept receives:", [round(x, 2) for x in weighted_sum(shares, VALUES)])
</script>
<script type="text/x-python" data-part="check">
_m = weighted_sum([0.5, 0.5], [[2, 0], [4, 8]])
assert _m != [2.0, 4.0], "Only the last vector is left. Keep what is already in the total: t + w * x."
assert _m != [6, 8], "The weights were not used. Scale each number by w before you add it."
assert _m == [3.0, 4.0], f"Half of [2, 0] plus half of [4, 8] is [3, 4]. You returned {_m}."
assert weighted_sum([2, -1], [[1, 1], [1, 3]]) == [1, -1], "Weights may be larger than 1 or negative: 2 × [1, 1] − [1, 3] = [1, −1]."
</script>
<div data-hint>Two things happen to each number: scale by <code>w</code>, then add to what is there.</div>
<div data-hint><code>t + w * x</code></div>
</py-cell>

`cat` gets a share of 0.975, so `slept` receives about `[3.90, 0.04]`: nearly all of `cat`'s value `[4, 0]`. The word `slept` now carries "an animal did this". That is one attention output, and you made it with dot, scale and add.

A real model also divides the scores by a constant, which Go deeper explains, and hides the words that come later.

## Break it

<break-it id="b1">

**Experiment 1: two sizes.** A key arrives with one number missing: `[2, 1]` instead of `[2, 1, 0]`. The query still has three. Many people write `dot` with a plain `zip`.

<predict-q id="b1-p" kind="choice">

What does `dot([2, 1, -1], [2, 1])` do with a plain `zip`?

- It raises an error
- <span data-correct>It returns 5</span>
- It returns 4

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a number is missing" uses="vec_ops">
<script type="text/x-python" data-part="starter">
def loose_dot(a, b):
    return sum(x * y for x, y in zip(a, b))          # plain zip

print("plain zip:", loose_dot(QUERY, [2, 1]))
try:
    print("strict zip:", dot(QUERY, [2, 1]))         # the supplied dot uses strict=True
except ValueError as error:
    print("strict zip: ValueError:", error)
</script>
</py-cell>

<div slot="why">

**It returns 5**, the right answer for `cat` here, by luck. `zip` stops at the shorter list, and the third position is never compared. Python's own documentation warns that without `strict=True` "any bug that results in iterables of different lengths will be silenced".

The size of a vector is part of its type, and a plain list does not enforce it. NumPy raises an error for `@` on lists of different sizes. But no check can find two vectors of the *same* size from two different models. Their positions mean different things, and the score is noise. Store the model's name beside every vector.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a loud key.** The key of `slept` is `[0, 1, 0]`. It matches one part of the query and scores 1. Now make it ten times as long: `[0, 10, 0]`. Its direction does not change.

<predict-q id="b2-p" kind="choice">

Who gets the largest share now?

- Still `cat`. Its direction fits better
- <span data-correct>`slept`, by far</span>
- Both about half

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · longer, not better" uses="vec_ops">
<script type="text/x-python" data-part="starter">
keys = [list(key) for key in KEYS]
keys[3] = [10 * x for x in keys[3]]            # slept, ten times as long

raw = [dot(QUERY, key) for key in keys]
shares = softmax(raw)
for word, key, score, share in zip(WORDS, keys, raw, shares):
    direction = round(cosine(QUERY, key), 3) if any(key) else "none"     # all zeros: no direction
    print(f"{word:6} score {score:3}  share {share:.3f}  cosine {direction}")
</script>
</py-cell>

<div slot="why">

**`slept`, with a share of 0.993.** Its score went from 1 to 10. The cosine still prefers `cat`, 0.913 against 0.408, because it divides the lengths away.

Is that a bug? It depends on who made the lengths. In search you compare texts, and a longer vector should not win, so you divide by the lengths first. In attention the model learned the lengths, and it can use them to say "this word matters". So attention keeps the raw dot product.

</div>
</break-it>

## In real models

**Search and embeddings.** A text becomes one vector, and texts with similar meaning point in similar directions. Search is Step 3 with a question as the query. [Semantic search](#/l/9-rag/semantic-search) builds it on real embeddings.

**Attention.** The paper that introduced the transformer describes your Steps 3 and 4: "We compute the dot products of the query with all keys, divide each by √dₖ, and apply a softmax function to obtain the weights on the values." The output is "a weighted sum of the values". Here dₖ is the number of numbers in a key. In nanoGPT, a short public program that can train and run GPT-2, the scores are one line:

```python
att = (q @ k.transpose(-2, -1)) * (1.0 / math.sqrt(k.size(-1)))
```

`@` is many dot products at once. That is [the next lesson](#/l/1-neural-networks/matrices).

**The next word.** After its last layer a model holds one vector for the current position. It takes the dot product with one stored vector for every token it knows. Each result is a [[logit]]: the score of that token before softmax. Softmax turns the logits into shares, and the next token is picked using those shares, as [sampling](#/l/0-start/sampling) shows. By default nanoGPT has 50,304 tokens and 768 numbers per vector. So one choice of a token costs 50,304 dot products, or 38,633,472 multiplications.

**Adding.** Each block of nanoGPT ends its attention part with `x = x + self.attn(...)`. The result of looking around is *added* to the word's own vector. It is the `add` from the top of this page.

**A neuron** is a dot product too: inputs with weights, plus one number. You train one in [a neuron](#/l/1-neural-networks/a-neuron).

<figure class="hand-note">
<svg viewBox="0 0 440 176" role="img" aria-label="Crossed out: a high dot product means similar. The right version: a high dot product means same direction, or long, or both.">
  <text x="12" y="34" font-size="22">high dot product = similar</text>
  <path class="ink no" d="M6 29 L282 22"/>
  <text x="298" y="34" font-size="17" class="soft">not always</text>
  <path class="ink" d="M40 48 L40 74 M33 66 L40 76 L47 66"/>
  <text x="12" y="106" font-size="22">same direction, or long, or both</text>
  <path class="ink hl" d="M10 116 Q160 124 336 114"/>
  <text x="12" y="148" font-size="18" class="soft">want direction only? divide by both lengths</text>
</svg>
</figure>

**What to do with this as an engineer**

1. When a score surprises you, print the two lengths first.
2. Treat the size of a vector and the model that made it as part of its type.
3. Ask of every dot product: which side is the question, and which side is the answer?

## Go deeper

### Why the loop and the shadow give the same number

The picture says "length times shadow". The code multiplies positions. Nothing so far explains why they agree. Three small steps do.

**Step A. The dot product can be written with lengths only.** The square of a length is a vector dotted with itself. Do that for `a + b`, and multiply out as you would with ordinary numbers:

```
(a + b)·(a + b)  =  a·a  +  2 (a·b)  +  b·b
```

Move things around:

```
a·b  =  ( length(a+b)²  −  length(a)²  −  length(b)² ) / 2
```

Check with `[4, 3]` and `[2, 4]`. The sum is `[6, 7]`, with length² 36 + 49 = 85. So (85 − 25 − 20) / 2 = 20. ✓

**Step B. Turning the paper changes no length.** Turn both arrows together. Every length stays, also that of `a + b`. By Step A the dot product stays too.

**Step C. Turn until *a* lies along the first axis.** Now *a* is `[5, 0]`. The first number of *b* is how far it reaches along *a*: the shadow, 4. Its second number is whatever is left, and it is 2, since 4² + 2² = 20 is still *b*'s length squared. The loop gives `5×4 + 0×2 = 20`. The zero removes everything except the shadow. ∎

This works for 768 numbers as well as for 2. It also shows that the order does not matter: the shadow of *a* on *b*, times the length of *b*, is the same number.

The shadow divided by *b*'s own length is the [[cosine|cosine-similarity]] of the angle between the arrows. So textbooks write **a** · **b** = ‖**a**‖ ‖**b**‖ cos θ. The Greek letter θ ("theta") is just the name of the angle. For our pair the cosine is 4 / √20 ≈ 0.894.

### Which positions made the score?

A dot product is a sum, so it can be split into its parts, like a bill. That makes it one of the few things in a model that you can debug by reading.

<py-cell id="d1-parts" title="Exercise · the bill of a score" uses="vec_ops">
<script type="text/x-python" data-part="starter">
def parts(a, b, names):
    """(name, what this position added), the largest effect first, whatever its sign."""
    rows = [(name, ____) for name, x, y in zip(names, a, b, strict=True)]
    return sorted(rows, key=lambda row: ____, reverse=True)

for word, key in zip(WORDS, KEYS):
    print(word, parts(QUERY, key, NAMES))
</script>
<script type="text/x-python" data-part="solution">
def parts(a, b, names):
    """(name, what this position added), the largest effect first, whatever its sign."""
    rows = [(name, x * y) for name, x, y in zip(names, a, b, strict=True)]
    return sorted(rows, key=lambda row: abs(row[1]), reverse=True)

for word, key in zip(WORDS, KEYS):
    print(word, parts(QUERY, key, NAMES))
</script>
<script type="text/x-python" data-part="check">
_p = parts([2, 1, -1], [2, 1, 0], NAMES)
assert dict(_p) == {"names a thing": 4, "is alive": 1, "describes": 0}, f"For cat the three positions add 4, 1 and 0. Yours: {_p}. One position adds x * y."
_q = parts([1, 1, 1], [1, -5, 2], ["p", "q", "r"])
assert [n for n, _ in _q] != ["r", "p", "q"], "You sorted by the number itself, so −5 came last. It has the largest effect. Sort by abs(...)."
assert _q == [("q", -5), ("r", 2), ("p", 1)], f"Expected q (−5) first, then r (2), then p (1). Yours: {_q}."
</script>
<div data-hint>One position adds <code>x * y</code>.</div>
<div data-hint>The effect without its sign is <code>abs(row[1])</code>.</div>
</py-cell>

For `cat`, "names a thing" gives 4 of the 5 points. The comparison with a bill stops at the names. In a real embedding nobody knows what position 217 means, so the largest part points to a position and explains nothing. What you can still do is ask whether one position dominates *every* score. That is a sign of a scaling problem.

Because it is a sum, it also splits the other way: `dot(q, a + b)` equals `dot(q, a) + dot(q, b)`. If a document vector is a sum of parts, its score is the sum of the parts' scores.

### Why attention divides by √dₖ

Longer lists give larger scores, even when they have nothing in common. The paper gives the reason in a footnote. If the numbers in *q* and *k* are random, "with mean 0 and variance 1", then their dot product "has mean 0 and variance dₖ".

In plain words: *mean 0* says they are positive as often as negative. [[Variance]] is the average of the squared distance from the mean, so its square root is the typical size. The sum of 768 random products does not grow 768 times, because plus and minus partly cancel. It grows with the root, about 28 times.

Measure it. `random_vector(d, rng)` returns `d` such numbers.

<py-cell id="d2-spread" title="Exercise · how large is a meaningless score?" uses="vec_ops">
<script type="text/x-python" data-part="starter">
def typical_dot(d, pairs=400):
    """The typical size of the dot product of two random vectors with d numbers."""
    rng = new_rng()
    squares = []
    for _ in range(pairs):
        q, k = random_vector(d, rng), random_vector(d, rng)
        squares.append(____)                          # the score, squared
    return math.sqrt(sum(squares) / pairs)

def scaled(score, d):
    return ____                                       # what the paper does to a score

for d in (4, 16, 64, 256):
    t = typical_dot(d)
    print(f"d {d:3}  typical score {t:6.2f}  after scaling {scaled(t, d):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def typical_dot(d, pairs=400):
    """The typical size of the dot product of two random vectors with d numbers."""
    rng = new_rng()
    squares = []
    for _ in range(pairs):
        q, k = random_vector(d, rng), random_vector(d, rng)
        squares.append(dot(q, k) ** 2)                # the score, squared
    return math.sqrt(sum(squares) / pairs)

def scaled(score, d):
    return score / math.sqrt(d)                       # what the paper does to a score

for d in (4, 16, 64, 256):
    t = typical_dot(d)
    print(f"d {d:3}  typical score {t:6.2f}  after scaling {scaled(t, d):.2f}")
</script>
<script type="text/x-python" data-part="check">
_t = typical_dot(64)
assert _t > 0, "The result is 0 or less. Did you append the squared score?"
assert abs(_t - 8) < 1.5, f"For 64 numbers the typical size should be near 8, the root of 64. Yours is {_t:.2f}. Append dot(q, k) ** 2."
assert abs(scaled(8, 64) - 0.125) > 1e-9, "You divided by d. The size grows with the ROOT of d, so divide by math.sqrt(d)."
assert abs(scaled(8, 64) - 1) < 1e-9, f"scaled(8, 64) should be 8 / 8 = 1. You returned {scaled(8, 64)!r}."
</script>
<div data-hint>The score is <code>dot(q, k)</code>. Square it with <code>** 2</code>. "Expected a nonnegative input" means that it is not squared yet.</div>
<div data-hint><code>score / math.sqrt(d)</code></div>
</py-cell>

Four times as many numbers, about twice the score: 1.95, 4.35, 7.98, 15.32. After scaling, all stay near 1.

Why does it matter? Softmax looks at differences between scores. With scores of size 15, one word takes nearly everything by chance, before the model has learned anything. The paper suspects that this pushes softmax "into regions where it has extremely small gradients", which means that training hardly moves. [Scaling and the causal mask](#/l/3-transformer/scaling-and-the-causal-mask) removes the division and watches.

### In many dimensions, strangers stand at right angles

The same experiment has a second result. Take the cosine of two random vectors and drop its sign. On 400 pairs the average was 0.64 with 2 numbers, 0.22 with 16, 0.048 with 256 and 0.029 with 768.

On paper two random arrows often point roughly the same way. With 768 numbers they hardly ever do. There is room for very many directions that have almost nothing to do with each other. Two consequences:

- A cosine of 0.3 between long vectors can be a strong signal. But real embeddings are not random, and a model may give unrelated texts a clearly positive score. So measure what "unrelated" scores with *your* model before you choose a limit.
- Your feeling for 2D pictures is right about the arithmetic and wrong about how crowded the space is.

### When to divide by the lengths

| You want | Use | Because |
|---|---|---|
| Texts about the same thing | cosine | The length of an embedding is rarely part of the question |
| The same, fast | normalise once when you store, then plain dot | One division per document, not one per comparison |
| Attention, logits, a neuron | plain dot | The model learned the lengths. Dividing them away removes information |
| To follow an embedding model's instructions | what its page says | Some are trained for the dot product, and their lengths carry meaning |

With all lengths equal to 1, dot and cosine are the same number. A mix is the usual accident: the documents were normalised and the questions were not. The ranking for *one* question stays right, since its length multiplies every score alike. A fixed limit such as "at least 0.5" is then wrong.

### The same in NumPy

This cell needs the real NumPy, which your browser downloads. As the top of the page says, the author could try it only with an imitation.

<py-cell id="d3-numpy" title="One line per operation" uses="vec_ops" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

q, K, V = np.array(QUERY), np.array(KEYS), np.array(VALUES)
print("shapes:", q.shape, K.shape, V.shape)

s = K @ q                                  # four dot products, no loop
print("scores:", s.tolist())
print("by hand:", (K * q).sum(axis=1).tolist())

shares = np.array(softmax(s.tolist()))
print("mix:", [round(x, 2) for x in (shares @ V).tolist()])
print("length of q:", round(float(np.linalg.norm(q)), 3))
</script>
</py-cell>

`K @ q` is your `scores`. `shares @ V` is your `weighted_sum`: the same operator, with the vector on the other side. The next lesson explains how one operator can do both.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| One document wins every search | Its vector is long | Print the lengths. Normalise |
| Scores look random after an upgrade | Vectors from two models in one index | Store the model's name with each vector |
| A score is right for some rows, wrong for others | `zip` cut a short vector | `strict=True`, or assert the size when you store |
| `ZeroDivisionError`, or `nan` in NumPy | The length of an all-zero vector, often an empty text | Refuse empty texts. A zero vector has no direction |
| A cosine slightly above 1, such as 1.0000000000000002 | Rounding in the last digit | Compare with a tolerance. Clip before you compute an angle |
| `a * b` returns a list of numbers | In NumPy `*` multiplies positions and does not add | Use `@` |

### Harder exercises

1. Write `split(b, a)`: the part of *b* along *a*, and the rest. For `[2, 4]` and `[4, 3]` the first is `[3.2, 2.4]` and the rest is `[-1.2, 1.6]`. Check that the two parts have dot product 0.
2. Change `QUERY` so that `slept` looks at `tired`. How few numbers must you change?
3. In Step 4, divide the scores by √3 first. Does `cat` gain or lose? (Its share falls from 0.975 to 0.853. Say why.)
4. Two unit vectors have a dot product of 0.9. How far apart are their tips? Use Step A with `a − b`. (The square of the distance is 2 − 2 × 0.9 = 0.2.)

### Interview questions

**What does a dot product measure?** Agreement in direction, multiplied by both lengths. It is the length of one vector times the shadow of the other on it. Positive means roughly the same way, zero a right angle, negative against each other.

**Dot product or cosine for retrieval?** Cosine if length is not meant to count, which is the usual case. In practice, normalise when you store and use the dot product. If the embedding model's documentation asks for one of them, follow it.

**Why is attention divided by √dₖ?** For random vectors the typical size of a dot product grows with √dₖ. Large scores make softmax give nearly everything to one position, and its gradients become tiny. The division keeps the scores near the same size for any dₖ.

**A document is returned for every query. What do you check first?** The lengths. A long vector wins with the raw dot product even when its direction fits badly.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="length of one × shadow of the other">

Two ways lead to the dot product of *a* and *b*. Name both.

<div slot="answer">

Multiply matching positions and add. Or: the length of *a* times the shadow of *b* on *a*. For `[4, 3]` and `[2, 4]`: 8 + 12 = 20, and 5 × 4 = 20.

</div>
</recall-q>
<recall-q id="r2">

A key becomes ten times as long. Its direction stays. What happens to its score, its cosine and its share in attention?

<div slot="answer">

The score is multiplied by ten. The cosine does not change. If the score was positive, the share grows, and it can take nearly everything.

</div>
</recall-q>
<recall-q id="r3">

Name the vector operation behind each: finding who to look at, collecting what they hand over, choosing the next token.

<div slot="answer">

Dot product of the query with each key. Scale each value by its share, then add. Dot product of the final vector with one stored vector for each token.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="3b1b-dot-products,3b1b-transformers-embeddings,vaswani-attention-2017"></res-list>
