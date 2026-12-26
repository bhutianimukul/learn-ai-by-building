---
id: 3-transformer/rope
title: Position 2: RoPE
build: Turn every query and every key by its position, like the hand of a clock. Then move the whole text by 100 places and see that no score changes: only the distance counts.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["dot-product", "softmax", "numpy-matmul"]
widget: rope
sources:
  - Su et al., RoFormer, Enhanced Transformer with Rotary Position Embedding | https://arxiv.org/abs/2104.09864 | 2021
  - EleutherAI, Rotary Embeddings, A Relative Revolution | https://blog.eleuther.ai/rotary-embeddings/ | 2021-04-20
  - Hugging Face Transformers, modeling_llama.py | https://github.com/huggingface/transformers/blob/main/src/transformers/models/llama/modeling_llama.py | opened 2026-12-26
  - Hugging Face Transformers, convert_llama_weights_to_hf.py | https://github.com/huggingface/transformers/blob/main/src/transformers/models/llama/convert_llama_weights_to_hf.py | opened 2026-12-26
  - Meta, Llama, model.py | https://github.com/meta-llama/llama/blob/main/llama/model.py | opened 2026-12-26
  - Chen et al., Extending Context Window of Large Language Models via Positional Interpolation | https://arxiv.org/abs/2306.15595 | 2023
---

In [the last lesson](#/l/3-transformer/positional-encoding) you added a clock hand to every word. It worked. But meaning and place were now mixed in one vector, and a score could depend on *where in the text* two words stand.

That is rarely what language needs. "The word just before me" means the same on page 1 and on page 100. What counts is the **distance**.

RoPE, *rotary position embedding*, gets this with one idea. It adds nothing. It **turns** the query and the key, each by its own position. When both are turned, only the difference between the two turns is left, and that is the distance.

### What runs on this page

- **The head from [Self-attention](#/l/3-transformer/self-attention)**, with the same four words and the same invented matrices. No model runs and nothing is trained.
- **All code is plain Python, and every result in the text was printed by it.** The author ran every cell in terminal Python, not in the browser.

## Predict

Two numbers can be drawn as an arrow: the first says how far right, the second how far up. The query of `slept` is `[1, 0]`, an arrow to the right. The key of `cat` is `[3, 0]`, three times as long, in the same direction. Their score is 1 × 3 + 0 × 0 = **3**.

Now turn *both* arrows by a right angle, against the clock. The query becomes `[0, 1]` and the key `[0, 3]`.

<predict-q id="p-both" kind="number" answer="3">

What is their score now?

<div slot="reveal">

**3.** 0 × 0 + 1 × 3. The arrows look somewhere else, but they still point the same way. Turning both by the same amount never changes a dot product.

So what happens when one is turned a little *more* than the other? That is this lesson.

</div>
</predict-q>

## Play

The two arrows are the query of `slept` and the key of `cat`. Each turns by one hour of a clock, 30 degrees, for every position.

1. Move `slept` to 4, 5 and 6, with `cat` at 2. When does the score reach 0?
2. Press **Both one place later** many times. What moves, and what does not?
3. Press **Turn only the query** and do the same again.

<turn-board id="tboard"></turn-board>

The player takes your two positions.

<flow-player flow="rope-score" input-from="#tboard" title="From two positions to one score"></flow-player>

## The idea

### A dot product sees lengths and one angle

For two arrows the [dot product](#/l/1-neural-networks/vectors-and-dot-products) has a second reading:

```
dot product  =  length of one  ×  length of the other  ×  fit
```

The **fit** depends only on the angle between them. On a clock face:

| Angle between | 0 hours | 1 hour | 2 hours | 3 hours | 6 hours |
|---|---|---|---|---|---|
| fit | 1 | 0.87 | 0.5 | 0 | −1 |

The fit is the cos from the last lesson. Three hours are a right angle.

### Turn by position

Now the rule of [[RoPE|rope]]. Choose a speed, here one hour per word. **Turn the query at position a by a hours. Turn the key at position b by b hours.**

`slept` stands at 3 and `cat` at 2. The query turns by 3 hours, the key by 2. They pointed the same way before, so now there is 1 hour between them. The score is 1 × 3 × 0.87 = **2.60**.

Put 100 words in front of the sentence. Now the turns are 103 and 102 hours. Between them there is still 1 hour, and the score is still 2.60.

<predict-q id="i-two" kind="number" answer="1.5" tolerance="0.01">

`cat` moves one place further away, to position 1. What is the score with `slept` at 3?

<div slot="reveal">

**1.5.** Two hours apart, so the fit is 0.5: 1 × 3 × 0.5.

</div>
</predict-q>

The position of each word goes in, and only the distance comes out. No pair of words has to be looked at to make that happen: each word turns on its own.

<figure class="hand-note">
<svg viewBox="0 0 440 214" role="img" aria-label="Left: query at position 3 and key at position 2, one hour apart. Right: both moved 100 places, the pair of arrows has turned as a whole, still one hour apart.">
  <circle class="ink" cx="98" cy="96" r="70"/>
  <path class="ink hl" d="M98 96 L98 52"/>
  <path class="ink" d="M98 96 L130 41"/>
  <text x="82" y="46" font-size="17">q</text>
  <text x="136" y="50" font-size="17">k</text>
  <text x="98" y="196" font-size="18" text-anchor="middle">places 3 and 2</text>
  <text x="220" y="92" font-size="24" text-anchor="middle">→</text>
  <text x="220" y="120" font-size="16" text-anchor="middle" class="soft">+ 100</text>
  <circle class="ink" cx="342" cy="96" r="70"/>
  <path class="ink hl" d="M342 96 L304 118"/>
  <path class="ink" d="M342 96 L278 96"/>
  <text x="308" y="138" font-size="17">q</text>
  <text x="284" y="88" font-size="17">k</text>
  <text x="342" y="196" font-size="18" text-anchor="middle">places 103 and 102</text>
</svg>
</figure>

## Code along

Four steps. Already loaded: `X`, the three matrices, `matmul`, `transpose`, `softmax_rows`, `hide_future`, `show`, and `HOUR`, the angle of one hour.

### Step 1: turn an arrow

Start with an arrow of length 1 that points right, `[1, 0]`. Turn it. Its tip is now `c` to the right and `s` up. Python knows both: `math.cos(angle)` and `math.sin(angle)`. (In the last lesson sin was "right". There the hand started at 12 and ran clockwise. Here it starts at 3 and runs the other way, as in all RoPE code.)

An arrow that points up, `[0, 1]`, is a quarter turn ahead. After the same turn its tip is at `[−s, c]`.

Any arrow `[x, y]` is x times the first plus y times the second:

```
new right  =  x · c  −  y · s
new up     =  x · s  +  y · c
```

<py-cell id="s1-turn" title="Step 1 · turn one arrow" uses="attention,positions">
<script type="text/x-python" data-part="starter">
def turn(pair, angle):
    """The arrow [x, y] turned against the clock."""
    x, y = pair
    c, s = math.cos(angle), math.sin(angle)
    return [x * c - y * s, ____]

for hours in range(4):
    print(hours, "hours:", rounded([turn([3, 0], hours * HOUR)])[0])
</script>
<script type="text/x-python" data-part="solution">
def turn(pair, angle):
    """The arrow [x, y] turned against the clock."""
    x, y = pair
    c, s = math.cos(angle), math.sin(angle)
    return [x * c - y * s, x * s + y * c]

for hours in range(4):
    print(hours, "hours:", rounded([turn([3, 0], hours * HOUR)])[0])
</script>
<script type="text/x-python" data-part="check">
_a, _b = turn([3, 0], 3 * HOUR), turn([0, 2], 3 * HOUR)
assert abs(_a[1] - 3) < 1e-9, f"[3, 0] turned by 3 hours should point up: [0, 3]. Yours: {rounded([_a])[0]}. The x part goes up by x * s."
assert rounded([_b]) == [[-2, 0]], f"[0, 2] turned by 3 hours should point left: [-2, 0]. Yours: {rounded([_b])[0]}."
_l = turn([1, 2], HOUR)
assert abs(math.hypot(*_l) - math.hypot(1, 2)) < 1e-9, "The arrow changed its length. A turn never does that. Look at the sign of y * c: it is a plus."
</script>
<div data-hint>The second line of the box above.</div>
<div data-hint><code>x * s + y * c</code></div>
</py-cell>

Follow `[3, 0]`: one hour gives `[2.6, 1.5]`, two hours `[1.5, 2.6]`, three hours `[0, 3]`. The length stays 3 all the way.

The length of any arrow `[x, y]` is the square root of x² + y² (Pythagoras' rule, `math.hypot` in Python). `[3, 4]` has the length 5.

### Step 2: every row by its own position

Row p of the queries is turned by p steps, and the same for the keys. `start` says at which position the text begins.

<py-cell id="s2-rows" title="Step 2 · turn queries and keys, then move the text" uses="attention,positions" needs="s1-turn">
<script type="text/x-python" data-part="starter">
Q, K = matmul(X, transpose(WQ)), matmul(X, transpose(WK))       # as in self-attention

def turn_rows(rows, speed, start=0):
    """Row p stands at position start + p. Turn it by that many steps."""
    return [turn(row, ____) for p, row in enumerate(rows)]

def scores_from(start):
    return matmul(turn_rows(Q, HOUR, start), transpose(turn_rows(K, HOUR, start)))

show("scores, text starts at 0", scores_from(0))
show("scores, text starts at 100", scores_from(100))
print("same:", rounded(scores_from(0), 9) == rounded(scores_from(100), 9))
</script>
<script type="text/x-python" data-part="solution">
Q, K = matmul(X, transpose(WQ)), matmul(X, transpose(WK))       # as in self-attention

def turn_rows(rows, speed, start=0):
    """Row p stands at position start + p. Turn it by that many steps."""
    return [turn(row, (start + p) * speed) for p, row in enumerate(rows)]

def scores_from(start):
    return matmul(turn_rows(Q, HOUR, start), transpose(turn_rows(K, HOUR, start)))

show("scores, text starts at 0", scores_from(0))
show("scores, text starts at 100", scores_from(100))
print("same:", rounded(scores_from(0), 9) == rounded(scores_from(100), 9))
</script>
<script type="text/x-python" data-part="check">
_t = turn_rows([[1, 0], [1, 0]], HOUR)
assert rounded([_t[1]]) != [[1, 0]], "The word at position 1 did not turn. The angle is the position times the speed."
assert rounded(_t) == [[1, 0], [0.87, 0.5]], f"[1, 0] at the positions 0 and 1 should give [1, 0] and [0.87, 0.5]. Yours: {rounded(_t)}."
assert rounded(turn_rows([[1, 0]], HOUR, 3)) == [[0, 1]], "With start = 3 the first row stands at position 3 and should be turned by 3 hours. Add start to p."
</script>
<div data-hint>The position is <code>start + p</code>.</div>
<div data-hint><code>(start + p) * speed</code>, with the brackets.</div>
</py-cell>

Two equal tables. You moved the text by 100 places, every arrow points somewhere else, and not one score changed.

Check the row of `slept`: 0, 1.73, 2.60, 1. The cat's 2.60 is 3 × 0.87. Without turning, the row was 0, 0, 3, 1.

### Step 3: into the head

One line of the head changes. **Only queries and keys are turned.** The values stay as they are: position should decide *whom* a word listens to, not change *what* it hears.

<py-cell id="s3-head" title="Step 3 · a head with RoPE" uses="attention,positions" needs="s2-rows">
<script type="text/x-python" data-part="starter">
def rope_head(X, WQ, WK, WV, speed):
    Q, K, V = (matmul(X, transpose(W)) for W in (WQ, WK, WV))
    ____                                                         # turn what has to be turned
    shares = softmax_rows(hide_future(matmul(Q, transpose(K))))
    return shares, matmul(shares, V)

shares, out = rope_head(X, WQ, WK, WV, HOUR)
show("shares", shares, digits=3)
show("collected [a thing, a description]", out)
</script>
<script type="text/x-python" data-part="solution">
def rope_head(X, WQ, WK, WV, speed):
    Q, K, V = (matmul(X, transpose(W)) for W in (WQ, WK, WV))
    Q, K = turn_rows(Q, speed), turn_rows(K, speed)              # turn what has to be turned
    shares = softmax_rows(hide_future(matmul(Q, transpose(K))))
    return shares, matmul(shares, V)

shares, out = rope_head(X, WQ, WK, WV, HOUR)
show("shares", shares, digits=3)
show("collected [a thing, a description]", out)
</script>
<script type="text/x-python" data-part="check">
_s, _o = rope_head(X, WQ, WK, WV, HOUR)
assert rounded([_s[3]]) != [[0.04, 0.04, 0.81, 0.11]], "These are the shares without any turning. Put the turned rows back into Q and K."
assert rounded([_s[3]], 3) == [[0.044, 0.248, 0.589, 0.119]], f"slept should have the shares 0.044, 0.248, 0.589, 0.119. Yours: {rounded([_s[3]], 3)[0]}. Did you turn both, the queries and the keys?"
assert rounded([_o[3]]) == [[2.36, 0.99]], f"The shares are right, but slept should collect [2.36, 0.99]. Yours: {rounded([_o[3]])[0]}. The values are not turned."
assert rounded(rope_head(X, WQ, WK, WV, 0)[1]) == rounded(head(X, WQ, WK, WV)[1]), "With speed 0 nothing turns, and you should get the old head."
</script>
<div data-hint>Two of the three tables go through <code>turn_rows</code>, with <code>speed</code>.</div>
<div data-hint><code>Q, K = turn_rows(Q, speed), turn_rows(K, speed)</code></div>
</py-cell>

`cat` still leads with 0.589, but `tired` rose from 0.04 to 0.248. Why? The query of `slept`, `[1, 0]`, and the key of `tired`, `[0, 2]`, stood at a right angle: fit 0. Two hours of distance brought them closer, to one hour, and the score became 2 × 0.87 = 1.73.

That is no bug. We chose these matrices for a head *without* turning. A model with RoPE learns its W_Q and W_K while the turning is on, so it can choose arrows that fit after the turn.

### Step 4: many pairs, many speeds

A real query has many numbers, 64 for example. Cut it into pairs. Each pair is its own small arrow with its own speed, from fast to slow, as with the clocks of the last lesson: pair i turns by 1 / 10000^(2i/d) per word.

One speed for all pairs would not do. A single clock repeats: at one hour per word, two words 14 places apart look like two words 2 places apart. The slow pairs tell apart what the fast ones confuse.

<py-cell id="s4-pairs" title="Step 4 · RoPE for any width" uses="attention,positions" needs="s1-turn">
<script type="text/x-python" data-part="starter">
def speeds(d, base=10000):
    return [1 / base ** (2 * i / d) for i in range(d // 2)]

def rope_row(row, p, base=10000):
    """One query or key at position p: every pair turned by p times its own speed."""
    turned = []
    for i, speed in enumerate(speeds(len(row), base)):
        turned += turn(____, p * speed)
    return turned

print("speeds for 4 numbers:", speeds(4))
print("[1, 0, 1, 0] at position 1:", rounded([rope_row([1, 0, 1, 0], 1)], 3)[0])

rng = new_rng(1)
q, k = random_matrix(2, 4, rng)                    # a random query and key with 4 numbers
for a, b in ((7, 5), (1007, 1005), (7, 4)):
    print(f"query at {a}, key at {b}: score {dot(rope_row(q, a), rope_row(k, b)):.4f}")
</script>
<script type="text/x-python" data-part="solution">
def speeds(d, base=10000):
    return [1 / base ** (2 * i / d) for i in range(d // 2)]

def rope_row(row, p, base=10000):
    """One query or key at position p: every pair turned by p times its own speed."""
    turned = []
    for i, speed in enumerate(speeds(len(row), base)):
        turned += turn(row[2 * i:2 * i + 2], p * speed)
    return turned

print("speeds for 4 numbers:", speeds(4))
print("[1, 0, 1, 0] at position 1:", rounded([rope_row([1, 0, 1, 0], 1)], 3)[0])

rng = new_rng(1)
q, k = random_matrix(2, 4, rng)                    # a random query and key with 4 numbers
for a, b in ((7, 5), (1007, 1005), (7, 4)):
    print(f"query at {a}, key at {b}: score {dot(rope_row(q, a), rope_row(k, b)):.4f}")
</script>
<script type="text/x-python" data-part="check">
assert rope_row([1, 2, 3, 4], 0) == [1, 2, 3, 4], f"At position 0 nothing turns, so [1, 2, 3, 4] should stay. Yours: {rope_row([1, 2, 3, 4], 0)}. Pair i is made of the numbers 2i and 2i + 1."
assert rounded([rope_row([1, 0, 1, 0], 1)], 3) == [[0.54, 0.841, 1, 0.01]], "At position 1 the first pair turns by 1 and the second by 0.01."
</script>
<div data-hint>Pair 0 is <code>row[0:2]</code>, pair 1 is <code>row[2:4]</code>.</div>
<div data-hint><code>row[2 * i:2 * i + 2]</code></div>
</py-cell>

Distance 2 gives 3.0557, at the positions 7 and 5 and also 1,000 words later. Distance 3 gives another score, 2.5809. Each pair knows only the distance, so their sum knows only the distance.

This is the complete method. Nothing in it is learned: RoPE has no parameters.

## Break it

<break-it id="b1">

**Experiment 1: turn only the query.** "The keys are just labels. It is enough if the word that asks is turned." It saves half of the work.

<predict-q id="b1-p" kind="choice">

The text starts at position 0, and then at position 100. What happens to the score of `slept` for `cat`?

- It is the same in both places, as before
- <span data-correct>It is different in the two places</span>
- It is 0 in both places

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one arrow stands still" uses="attention,positions">
<script type="text/x-python" data-part="starter">
Q, K = matmul(X, transpose(WQ)), matmul(X, transpose(WK))
for start in (0, 100):
    both = matmul(rope(Q, [HOUR], start), transpose(rope(K, [HOUR], start)))
    only = matmul(rope(Q, [HOUR], start), transpose(K))
    print(f"start {start:3}  both turned {rounded([both[3]])[0]}   only the query {rounded([only[3]])[0]}")
</script>
</py-cell>

<div slot="why">

**0 at the start, −2.6 a hundred words later.** The angle between the arrows is now the *position* of `slept`, not the distance. At position 3 the arrow is at a right angle to the cat's key. At position 103 it points almost away from it.

The same sentence would mean something else on every page. The difference of two turns is what makes RoPE work, so there must be two turns.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the new word starts at 0.** A model writes word by word. It keeps the keys of all earlier words, already turned. That store is the [[KV cache|kv-cache]]. Now `slept` arrives alone, as a text of one word, and the code gives it the position 0 and not 3.

<predict-q id="b2-p" kind="choice">

The right share of `tired` is 0.25. What happens to it?

- Nothing. The words and the kept keys are the same
- The program stops with an error
- <span data-correct>It falls to about 0.04</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the wrong position for a new word" uses="attention,positions">
<script type="text/x-python" data-part="starter">
Q, K = matmul(X, transpose(WQ)), matmul(X, transpose(WK))
kept = rope(K, [HOUR])[:3]                               # the turned keys of: the, tired, cat
for name, p in (("right", 3), ("restarted", 0)):
    query, own_key = turn(Q[3], p * HOUR), turn(K[3], p * HOUR)
    scores = [dot(query, key) for key in kept + [own_key]]
    print(f"slept at {p} ({name:9}) scores {rounded([scores])[0]}  shares {rounded([softmax(scores)], 3)[0]}")
</script>
</py-cell>

<div slot="why">

**0.043, and `slept` itself rises to 0.317.** All distances are wrong now. `tired` was two places back. The code sees it one place *ahead*, and its score falls from 1.73 to −1.

No shape is wrong and no error appears. The first generated tokens may even look fine, and the text gets worse the further it goes. If a model is good without a cache and bad with it, print the positions of the new tokens first.

</div>
</break-it>

## In real models

**The paper.** RoFormer (Su et al., 2021) describes it as "multiplying the context representations with a rotation matrix". Its goal is your Step 2: the score should depend only on the two words "and their relative position". Its speeds are 10000^(−2(i−1)/d), counted from i = 1. That is your `speeds`.

**The code.** The core of the Llama file in Hugging Face Transformers is five lines:

```python
def rotate_half(x):
    x1 = x[..., : x.shape[-1] // 2]
    x2 = x[..., x.shape[-1] // 2 :]
    return torch.cat((-x2, x1), dim=-1)

q_embed = (q * cos) + (rotate_half(q) * sin)
k_embed = (k * cos) + (rotate_half(k) * sin)
```

Read the first of the two results as `x · c − y · s` and `x · s + y · c`, for all pairs at once. There is no line for the values. One detail differs from yours: here number i forms a pair with number i + d/2, not with its neighbour. Go deeper shows what that can cost you.

**Where it happens.** Clocks and learned tables are added once, before the first layer. RoPE turns queries and keys *in every layer*, after W_Q and W_K. The vectors that travel through the model carry no position of their own.

<right-now checked="2026-12-26">

Settings in public files. The base is called `rope_theta`.

| Model or code | base | numbers per head | positions |
|---|---|---|---|
| Meta's Llama code, default | 10,000 | | |
| Meta's Llama 3 code, default | 500,000 | | |
| SmolLM2 135M | 100,000 | 64 | 8,192 |
| Qwen3 0.6B | 1,000,000 | 128 | 40,960 |

</right-now>

The newer files use a larger base. Then the slow pairs turn even more slowly, and words far apart can still fit. Go deeper has the numbers.

**What to do with this as an engineer**

1. If you load weights into other code, three things about RoPE must match: the base, the layout of the pairs, and the counting of positions. None of them is visible in a shape.
2. A formula that works for every position is not a model that works for every length. The authors of a 2023 paper on longer contexts count RoPE among the encodings with "weak extrapolation properties".
3. Test it like you did: the same text with 100 added to all positions must give the same output, up to rounding.

<figure class="hand-note">
<svg viewBox="0 0 440 196" role="img" aria-label="Queries and keys are turned, in every layer. Values are not turned. No parameters.">
  <text x="14" y="38" font-size="21">q and k: turned by position</text>
  <path class="ink hl" d="M12 47 Q150 54 268 45"/>
  <text x="14" y="82" font-size="21">v: turned too</text>
  <path class="ink no" d="M8 77 L142 69"/>
  <text x="172" y="82" font-size="18" class="soft">what is said stays as it is</text>
  <text x="14" y="126" font-size="20">in every layer, 0 parameters</text>
  <text x="14" y="172" font-size="18" class="soft">must match: base, layout of pairs, counting</text>
</svg>
</figure>

## Go deeper

### The same proof with letters

You saw that only the distance is left. Here is why, in four lines. Take the query `[1, 0]` at position a and the key `[3, 0]` at position b. Write c and s for the cos and sin of each turn.

```
query  =  [c_a, s_a]
key    =  [3·c_b, 3·s_b]
score  =  3 · (c_a · c_b + s_a · s_b)
       =  3 · cos(turn a − turn b)
```

The last step is a school rule, cos(a − b) = cos a · cos b + sin a · sin b. With our numbers: turn a is 3 hours, so c = 0 and s = 1. Turn b is 2 hours, so c = 0.5 and s = 0.87. The score is 3 × (0 × 0.5 + 1 × 0.87) = 2.60.

For any two arrows: before the turn there is some angle between them. Turning the query by a steps and the key by b steps changes this angle by (a − b) steps. Lengths do not change. So the score depends on the two arrows and on a − b, and on nothing else.

Note that it is a − b with its sign. Take `[1, 0]` and `[0, 2]`. If the key stands two places *before* the query, the score is 1.73. Two places *after* it, −1.73. So RoPE can tell "before me" from "after me", which matters for models without a mask.

### Compared with adding

In the last lesson the score of two sums fell into four parts, and two of them mixed a word with an absolute place. RoPE has no such parts, because nothing is added.

| | Added clocks | Learned table | RoPE |
|---|---|---|---|
| Parameters | 0 | positions × width | 0 |
| Where | once, at the start | once, at the start | queries and keys, every layer |
| Score depends on | words, places, distance | words, places | words, distance |
| Changes the values | yes, they contain the position | yes | no |
| Extra work | one addition | one addition | turning q and k in every layer |

The extra work is small. A query with 64 numbers takes 128 multiplications and 64 additions, once per token and layer. The tables of cos and sin are computed in advance. And a key is turned by its *own* position, so it can be kept in the KV cache as it is. When the text grows, old keys stay valid.

EleutherAI tested RoPE in several setups in 2021 and reports that "it either matches or surpasses all other methods currently available for injecting positional information into transformers". That was their judgement at the time, on their tests.

### Two layouts, one silent bug

Which two numbers form a pair? You used neighbours: (0, 1), (2, 3). Meta's Llama code does the same. The Hugging Face code uses halves: (0, 2), (1, 3) for four numbers. Both are fine, because a model learns with whichever it gets. But weights trained with one layout must be reordered for the other. The conversion script of Hugging Face has a function for this, with the comment "permute for sliced rotary".

Build the halves layout, and see what happens without the reordering.

<py-cell id="d1-layout" title="Exercise · neighbours or halves" uses="attention,positions">
<script type="text/x-python" data-part="starter">
def rope_halves(row, clock, p):
    """RoPE where number i forms a pair with number i + half. clock holds one speed per pair."""
    half = len(clock)
    pairs = [turn([row[i], ____], p * clock[i]) for i in range(half)]
    return [x for x, _ in pairs] + [y for _, y in pairs]

def to_halves(row):
    """Reorder [x0, y0, x1, y1] into [x0, x1, y0, y1]."""
    return ____

q, k = [1, 0, 2, 0], [2, 0, 0, 1]                      # made for the neighbours layout
clock = [HOUR, HOUR / 10]
for a, b in ((0, 0), (3, 1), (103, 101)):
    near = dot(rope([q], clock, a)[0], rope([k], clock, b)[0])
    good = dot(rope_halves(to_halves(q), clock, a), rope_halves(to_halves(k), clock, b))
    bad = dot(rope_halves(q, clock, a), rope_halves(k, clock, b))
    print(f"positions {a:3}, {b:3}: neighbours {near:5.2f}   halves, reordered {good:5.2f}   halves, not reordered {bad:5.2f}")
</script>
<script type="text/x-python" data-part="solution">
def rope_halves(row, clock, p):
    """RoPE where number i forms a pair with number i + half. clock holds one speed per pair."""
    half = len(clock)
    pairs = [turn([row[i], row[i + half]], p * clock[i]) for i in range(half)]
    return [x for x, _ in pairs] + [y for _, y in pairs]

def to_halves(row):
    """Reorder [x0, y0, x1, y1] into [x0, x1, y0, y1]."""
    return row[0::2] + row[1::2]

q, k = [1, 0, 2, 0], [2, 0, 0, 1]                      # made for the neighbours layout
clock = [HOUR, HOUR / 10]
for a, b in ((0, 0), (3, 1), (103, 101)):
    near = dot(rope([q], clock, a)[0], rope([k], clock, b)[0])
    good = dot(rope_halves(to_halves(q), clock, a), rope_halves(to_halves(k), clock, b))
    bad = dot(rope_halves(q, clock, a), rope_halves(k, clock, b))
    print(f"positions {a:3}, {b:3}: neighbours {near:5.2f}   halves, reordered {good:5.2f}   halves, not reordered {bad:5.2f}")
</script>
<script type="text/x-python" data-part="check">
assert to_halves([1, 2, 3, 4, 5, 6]) != [1, 2, 3, 4, 5, 6], "Nothing was reordered. First all x (every second number from 0), then all y (every second number from 1)."
assert to_halves([1, 2, 3, 4, 5, 6]) == [1, 3, 5, 2, 4, 6], f"[1, 2, 3, 4, 5, 6] should become [1, 3, 5, 2, 4, 6]. Yours: {to_halves([1, 2, 3, 4, 5, 6])}."
_r = rope_halves([1, 5, 0, 5], [3 * HOUR, 0], 1)
assert rounded([_r]) == [[0, 5, 1, 5]], f"The numbers 0 and 2 form the first pair. [1, 5, 0, 5] with a quarter turn for that pair should give [0, 5, 1, 5]. Yours: {rounded([_r])[0]}."
assert abs(near - good) < 1e-9 and abs(near - bad) > 1, "After reordering, both layouts must give the same score."
</script>
<div data-hint>With four numbers and <code>half = 2</code>, the partner of number 0 is number 2.</div>
<div data-hint><code>row[i + half]</code> and <code>row[0::2] + row[1::2]</code></div>
</py-cell>

Reordered, the scores agree: 1.21. Without reordering you get **−2.46** at distance 2.

Now look at what does *not* find this bug. At distance 0 all three agree, 2.00. And the wrong version gives −2.46 at the positions 3 and 1 and also at 103 and 101: it depends only on the distance, as it should. So the shift test passes. Only a comparison with the original program, on a text of several words, shows the mistake.

### What the base does

Take two equal arrows in every pair and move them apart. Each pair has a fit of cos(distance × speed). The average over all pairs says how much of the match is left.

<py-cell id="d2-base" title="Exercise · how fast does the fit fade?" uses="attention,positions">
<script type="text/x-python" data-part="starter">
def fade(distance, d, base):
    """The average fit over all d / 2 pairs, for equal arrows at this distance."""
    clock = speeds(d, base)
    return sum(____ for speed in clock) / len(clock)

DISTANCES = (0, 1, 10, 100, 1000, 10_000)
print("distance      ", DISTANCES)
for base in (10_000, 1_000_000):
    print(f"base {base:9,}", [round(fade(k, 64, base), 2) for k in DISTANCES])
    print(f"   the slowest pair needs {____:,.0f} words for a full turn")
</script>
<script type="text/x-python" data-part="solution">
def fade(distance, d, base):
    """The average fit over all d / 2 pairs, for equal arrows at this distance."""
    clock = speeds(d, base)
    return sum(math.cos(distance * speed) for speed in clock) / len(clock)

DISTANCES = (0, 1, 10, 100, 1000, 10_000)
print("distance      ", DISTANCES)
for base in (10_000, 1_000_000):
    print(f"base {base:9,}", [round(fade(k, 64, base), 2) for k in DISTANCES])
    print(f"   the slowest pair needs {FULL_TURN / speeds(64, base)[-1]:,.0f} words for a full turn")
</script>
<script type="text/x-python" data-part="check">
assert fade(0, 64, 10_000) == 1, f"At distance 0 the arrows are equal, so the fit is 1. Yours: {fade(0, 64, 10_000)}. The fit is the cos of the angle, and the angle is distance × speed."
assert round(fade(1000, 64, 10_000), 2) == 0.28, f"At distance 1000 with base 10,000 the fit should be 0.28. Yours: {fade(1000, 64, 10_000):.2f}."
</script>
<div data-hint>The angle between the two arrows of a pair is <code>distance * speed</code>.</div>
<div data-hint><code>math.cos(distance * speed)</code>, and <code>FULL_TURN / speeds(64, base)[-1]</code> for the slowest pair.</div>
</py-cell>

| Distance | 0 | 1 | 10 | 100 | 1,000 | 10,000 |
|---|---|---|---|---|---|---|
| base 10,000 | 1 | 0.97 | 0.66 | 0.56 | 0.28 | 0.05 |
| base 1,000,000 | 1 | 0.97 | 0.76 | 0.63 | 0.47 | 0.23 |

Two things to read here. First, with equal arrows near words fit better than far ones. The paper calls this "long-term decay". It is a tendency for equal arrows, and not a law for a trained head: W_Q and W_K can put the match into slow pairs, or choose arrows that fit best at one certain distance. Second, a larger base keeps more fit at long distances. The slowest pair needs 47,117 words for a full turn with the small base, and 4,080,185 with the large one.

You cannot change the base after training. The matrices were learned for these speeds. It is part of the model, like the weights.

### A longer text than in training

RoPE computes a turn for any position. But suppose a model was trained on texts of 4,096 tokens. Then it never saw two words 6,000 apart, and it never saw what its slow pairs do at that angle. The formula goes on. The training does not.

[[Position interpolation|position-interpolation]] (Chen et al., 2023) turns the question round: "instead of extrapolation, we directly down-scale the position indices". To read 8,192 tokens with a model trained on 4,096, multiply every position by one half. Position 8,000 becomes 4,000, an angle the model knows. The price is that neighbours now stand only half a step apart, which it does *not* know. So a short extra training follows. The authors extended Llama models to up to 32,768 positions "with minimal fine-tuning (within 1000 steps)".

When a configuration file has an entry such as `rope_scaling`, some method of this kind can be switched on. In the two model files of the table above it is empty (`null`).

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Good without a cache, worse with it | New tokens start again at position 0 | Print the position of each new token |
| Loaded weights: short texts passable, long ones bad | Wrong base, or the wrong layout of pairs | Compare the scores of one text with the original program |
| Adding 100 to all positions changes the output clearly | Only q or only k is turned, or positions are also added | The shift test from Step 2 |
| Different results for a text alone and in a padded batch | Counts differ, or padding is not hidden | Print positions and mask. With RoPE a pure shift does no harm |
| Small differences at large positions | cos and sin computed with too few digits | Compute the angles with 32 bits or more |
| Error about an odd size | The width of a head is odd, so one number has no partner | Width of a head must be even |

### Harder exercises

1. In the turn board, find all distances at which the score of `cat` is highest. Why is that a problem, and what solves it? (Every 12 places. Other pairs with other speeds.)
2. Turn the *word vectors* before W_Q and W_K, and not the queries and keys. Does the shift test still pass? Why not? (A matrix between two turns: they no longer cancel.)
3. Scale all positions by one half in `scores_from`. Which score does `slept` give `cat` now? (Half an hour apart: 3 × cos(15 degrees) = 2.90.)
4. Give `rope_head` a kept list of turned keys, and let it process one new word at a time. Compare with the full head for every word.

### Interview questions

**Explain RoPE in three sentences.** Cut each query and key into pairs of numbers and see each pair as an arrow. Turn it by an angle that is the position times a speed, with a different speed per pair. In the dot product only the difference of the two turns is left, so the score depends on the contents and on the relative distance.

**Why are values not turned?** Position should decide how much to take from a token. Turned values would make what arrives depend on the absolute place of the token, and nothing would cancel that turn.

**What does `rope_theta` do?** It is the base of the speeds. A larger base makes the slow pairs slower, so far positions are still told apart and still fit. It must have the same value as in training.

**RoPE works for any position. Why can't you just feed a longer text?** The model never trained on such distances. Position interpolation and similar methods map long positions to known angles, usually with some extra training.

**Why does RoPE go well with a KV cache?** Each key is turned by its own position, once. Later tokens do not change it, so it can be stored turned. The new token must continue the count.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

You turn a query by its position and a key by its position. Why does the score know only the distance?

<div slot="answer">

A dot product depends on the two lengths and on the angle between the arrows. A turn keeps the lengths. The angle changes by the difference of the two turns, which is the distance times the speed.

</div>
</recall-q>
<recall-q id="r2">

Which of query, key and value does RoPE turn, and where in the model?

<div slot="answer">

Queries and keys, not values. In every layer, after W_Q and W_K. It has no parameters.

</div>
</recall-q>
<recall-q id="r3">

You load a RoPE model into your own code. Which three things must match, although no shape shows them?

<div slot="answer">

The base of the speeds, the layout of the pairs (neighbours or halves), and the counting of positions, also for new tokens with a cache.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="su-roformer-2021,eleutherai-rotary-2021,chen-position-interpolation-2023"></res-list>
