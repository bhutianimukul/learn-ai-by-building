---
id: 3-transformer/assembling-a-gpt
title: Assembling a GPT
build: A whole GPT as one forward pass. Two tables at the entrance, a stack of blocks, one table at the exit, and the shape printed at every step.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["embedding", "softmax", "parameters"]
widget: assembling-a-gpt
sources:
  - Radford et al., Language Models are Unsupervised Multitask Learners (GPT-2) | https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf | 2019
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
  - Karpathy, microgpt.py | https://gist.github.com/karpathy/8627fe009c40f57531cb18360106ce95 | opened 2026-12-26
  - OpenAI, gpt-2, model.py and README | https://github.com/openai/gpt-2 | opened 2026-12-26
  - Hugging Face, gpt2, config.json | https://huggingface.co/openai-community/gpt2/blob/main/config.json | opened 2026-12-26
---

You have built every part: [heads](#/l/3-transformer/multi-head-attention), [positions](#/l/3-transformer/positional-encoding), [the plus and the norm](#/l/3-transformer/residuals-and-layernorm), [the feed-forward block](#/l/3-transformer/the-mlp-block). They are still loose parts on the table. Today they become one function: letters in, a score for every possible next letter out. That function is a GPT.

Little is new. What you learn is the *wiring*, and the habit that keeps it correct: know the shape after every step.

### What runs on this page

- **A real GPT, very small and untrained.** All its numbers are random. It runs every step that GPT-2 runs, and its predictions are worth nothing. The [next lesson](#/l/3-transformer/training-microgpt) trains exactly this model.
- **Its text** is letters, from the [made-up names](#/l/2-language-models/bigram-model) of module 2: 19 letters and the dot, which marks the start and the end of a name.

## Predict

The model has 20 symbols. You give it the text `.mi`, the start of a name. That is 3 symbols.

<predict-q id="p-scores" kind="number" answer="60">

How many scores come out?

<div slot="reveal">

**60.** 3 rows with 20 scores each. The row of `.` rates what follows `.`, the row of `m` rates what follows `.m`, and the row of `i` rates what follows `.mi`.

To continue the text you need only the last row. But training uses all of them: one text of 3 symbols is 3 exercises. The [mask](#/l/3-transformer/scaling-and-the-causal-mask) makes that fair, because no row has seen its own answer.

</div>
</predict-q>

## Play

Type some letters and change the sizes. The model is built new each time, with random numbers, and really runs.

1. Type one more letter. Which column changes, and which does not?
2. Go from 2 blocks to 3. How many trained numbers come with one block?
3. Double d from 12 to 24. Do the trained numbers of a block double?

<gpt-frame id="frame"></gpt-frame>

The player follows your text through the same model. Watch the right column.

<flow-player flow="text-through-a-gpt" input-from="#frame" title="From letters to scores"></flow-player>

## The idea

### Three parts

**The entrance.** Every symbol has an id, and every id has a row in a table `E`: its [embedding](#/l/2-language-models/embeddings-from-scratch). Every *place* has a row too, in a table `P`. Add the two. Now each symbol is a row of `d` numbers that says what it is and where it stands. These are [[learned positions|learned-positions]]: `P` starts random and is trained like everything else.

**The [[blocks|transformer-block]].** One block is the pair you know: attention, then feed-forward. Each reads a normalised copy and adds to the row:

```
x = x + attention( norm(x) )        look at the others
x = x + feed_forward( norm(x) )     think alone
```

A block takes `(T, d)` and returns `(T, d)`: T symbols, d numbers each. So you can stack any number of them. For engineers: they are middleware. Same type in, same type out, and the order matters. The comparison stops at who wrote them: nobody decides what block 2 does.

**The exit.** One last norm, then a table `U` with a row for each symbol. The score of a symbol is the dot product of its row in `U` with the row that came out of the blocks. This is the [[output head|output-head]]. Softmax turns the scores into probabilities.

<figure class="hand-note">
<svg viewBox="0 0 440 250" role="img" aria-label="Ids go through E and P into rows of shape T by d. The blocks keep that shape. The final norm and U turn it into T by 20 scores.">
  <text x="14" y="36" font-size="20">ids  (T)</text>
  <path class="ink" d="M46 46 L46 68 M40 60 L46 70 L52 60"/>
  <text x="14" y="92" font-size="20">E[id] + P[place]</text>
  <text x="250" y="92" font-size="20">(T, d)</text>
  <path class="ink" d="M46 102 L46 124 M40 116 L46 126 L52 116"/>
  <text x="14" y="148" font-size="20">block, block, …</text>
  <text x="250" y="148" font-size="20">(T, d)</text>
  <path class="ink hl" d="M246 157 Q276 163 306 156"/>
  <path class="ink" d="M46 158 L46 180 M40 172 L46 182 L52 172"/>
  <text x="14" y="204" font-size="20">norm, then U</text>
  <text x="250" y="204" font-size="20">(T, 20)</text>
  <text x="14" y="238" font-size="17" class="soft">the middle never changes shape. so stack it.</text>
</svg>
</figure>

<predict-q id="i-mixes" kind="choice">

Which step lets the row of `i` in `.mi` find out that an `m` stands before it?

- Adding the row of P
- <span data-correct>Attention</span>
- Feed-forward
- The table U

<div slot="reveal">

**Attention.** It is the only step in the whole model that reads across rows. All others treat each symbol alone. When information from one place is missing at another, there is only one part to suspect.

</div>
</predict-q>

## Code along

Four steps. Already loaded: `model = new_gpt()`, a dictionary with the tables `E`, `P`, `U` and a list `blocks`. It has d = 12, 3 heads, 2 blocks and room for 12 symbols. Also loaded are the parts of earlier lessons: `add`, `pre_norm`, `layer_norm`, `multi_head`, `feed_forward`, `matmul` and `transpose`.

### Step 1: the entrance

<py-cell id="s1-embed" title="Step 1 · what it is, and where it stands" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt">
<script type="text/x-python" data-part="setup">
model = new_gpt()
def shape(table):
    return (len(table), len(table[0]))
</script>
<script type="text/x-python" data-part="starter">
def embed(model, ids):
    """One row per symbol: its row in E plus the row of its place in P."""
    return [____ for t, i in enumerate(ids)]       # t is the place, i the id

ids = encode(".mi")
print("ids", ids)
X = embed(model, ids)
print("X", shape(X), " first numbers of the last row:", [round(v, 2) for v in X[-1][:4]])
</script>
<script type="text/x-python" data-part="solution">
def embed(model, ids):
    """One row per symbol: its row in E plus the row of its place in P."""
    return [add(model["E"][i], model["P"][t]) for t, i in enumerate(ids)]       # t is the place, i the id

ids = encode(".mi")
print("ids", ids)
X = embed(model, ids)
print("X", shape(X), " first numbers of the last row:", [round(v, 2) for v in X[-1][:4]])
</script>
<script type="text/x-python" data-part="check">
_m = {"E": [[1, 0], [0, 1], [5, 5]], "P": [[10, 10], [20, 20], [30, 30]]}
_o = embed(_m, [2, 0])
assert _o != [[5, 5], [1, 0]], "Only E arrived. Without P the model does not know where a symbol stands."
assert _o != [[35, 35], [11, 10]], "You took the row of P by the id. P has a row per place: use t."
assert _o != [[11, 10], [20, 21]], "The two indexes are swapped: E is asked with the id i, P with the place t."
assert _o == [[15, 15], [21, 20]], f"embed of ids [2, 0] should be [[15, 15], [21, 20]] in our test. Yours: {_o}. Add the two rows number by number, with add(a, b)."
</script>
<div data-hint>Two lookups: <code>model["E"][…]</code> and <code>model["P"][…]</code>. Which one gets the id?</div>
<div data-hint><code>add(model["E"][i], model["P"][t])</code></div>
</py-cell>

Three ids became a table of shape (3, 12). From here to the exit, this shape does not change.

### Step 2: one block

`pre_norm(X, part)` gives you `X + part(norm(X))`. The part is a function: a table in, a table of the same shape out.

<py-cell id="s2-block" title="Step 2 · attention, then feed-forward" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt" needs="s1-embed">
<script type="text/x-python" data-part="starter">
def run_block(X, block, h):
    """Two steps. Each reads a normalised copy and adds to the row."""
    attention = lambda rows: multi_head(rows, block, h)
    neurons = lambda rows: feed_forward(rows, block["keys"], block["values"], act=relu)
    X = ____
    return ____

after = run_block(X, model["blocks"][0], model["heads"])
print("in", shape(X), " out", shape(after))
</script>
<script type="text/x-python" data-part="solution">
def run_block(X, block, h):
    """Two steps. Each reads a normalised copy and adds to the row."""
    attention = lambda rows: multi_head(rows, block, h)
    neurons = lambda rows: feed_forward(rows, block["keys"], block["values"], act=relu)
    X = pre_norm(X, attention)
    return pre_norm(X, neurons)

after = run_block(X, model["blocks"][0], model["heads"])
print("in", shape(X), " out", shape(after))
</script>
<script type="text/x-python" data-part="check">
_b, _h = model["blocks"][1], model["heads"]
_att = lambda rows: multi_head(rows, _b, _h)
_ff = lambda rows: feed_forward(rows, _b["keys"], _b["values"], act=relu)
_same = lambda A, B: shape(A) == shape(B) and all(abs(a - b) < 1e-9 for x, y in zip(A, B) for a, b in zip(x, y))
_o = run_block(X, _b, _h)
assert not _same(_o, pre_norm(pre_norm(X, _ff), _att)), "Feed-forward ran first. Attention comes first: collect, then think."
assert not _same(_o, pre_norm(X, _ff)), "The result of attention got lost. The second step must start from the new X."
assert not _same(_o, _ff(_att(X))), "The plus and the norm are missing. Use pre_norm(X, attention)."
assert _same(_o, pre_norm(pre_norm(X, _att), _ff)), "The numbers differ from X = pre_norm(X, attention), then pre_norm(X, neurons)."
</script>
<div data-hint>The first line replaces X by X plus what attention says.</div>
<div data-hint><code>X = pre_norm(X, attention)</code>, then <code>return pre_norm(X, neurons)</code></div>
</py-cell>

(3, 12) in, (3, 12) out. That is the whole reason why depth is easy.

### Step 3: the GPT

<py-cell id="s3-gpt" title="Step 3 · symbols in, scores out" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt" needs="s2-block">
<script type="text/x-python" data-part="starter">
def gpt(model, ids, say=lambda name, table: None):
    X = embed(model, ids)
    say("E + P", X)
    for n, block in enumerate(model["blocks"], 1):
        ____                                            # the row goes through the block
        say(f"block {n}", X)
    last = ____                                         # the final norm, row by row
    say("norm", last)
    scores = matmul(last, transpose(model["U"]))        # each row against each of the 20 rows of U
    say("scores", scores)
    return scores

scores = gpt(model, encode(".mi"), say=lambda name, table: print(f"{name:8} {shape(table)}"))
probs = dict(zip(SYMBOLS, softmax(scores[-1])))         # the last row: what comes after .mi
print("most likely:", sorted(((round(p, 3), s) for s, p in probs.items()), reverse=True)[:3])
</script>
<script type="text/x-python" data-part="solution">
def gpt(model, ids, say=lambda name, table: None):
    X = embed(model, ids)
    say("E + P", X)
    for n, block in enumerate(model["blocks"], 1):
        X = run_block(X, block, model["heads"])                                            # the row goes through the block
        say(f"block {n}", X)
    last = [layer_norm(row) for row in X]                                         # the final norm, row by row
    say("norm", last)
    scores = matmul(last, transpose(model["U"]))        # each row against each of the 20 rows of U
    say("scores", scores)
    return scores

scores = gpt(model, encode(".mi"), say=lambda name, table: print(f"{name:8} {shape(table)}"))
probs = dict(zip(SYMBOLS, softmax(scores[-1])))         # the last row: what comes after .mi
print("most likely:", sorted(((round(p, 3), s) for s, p in probs.items()), reverse=True)[:3])
</script>
<script type="text/x-python" data-part="check">
_ids = encode(".ro")
_X = embed(model, _ids)
_head = lambda rows: matmul(rows, transpose(model["U"]))
_near = lambda A, B: all(abs(a - b) < 1e-9 for x, y in zip(A, B) for a, b in zip(x, y))
_o = gpt(model, _ids)
assert shape(_o) == (3, 20), f"3 symbols should give (3, 20). Yours: {shape(_o)}."
assert not _near(_o, _head([layer_norm(r) for r in _X])), "The blocks change nothing. Keep their result: X = run_block(…)."
_Y = _X
for _b in model["blocks"]:
    _Y = run_block(_Y, _b, model["heads"])
assert not _near(_o, _head(_Y)), "The final norm is missing. The rows leave the blocks in any size: normalise each row once more."
assert _near(_o, _head([layer_norm(r) for r in _Y])), "The scores differ from the reference. Every block should start from the X that the block before it returned."
</script>
<div data-hint><code>run_block</code> takes the rows, the block and <code>model["heads"]</code>, and returns new rows.</div>
<div data-hint><code>X = run_block(X, block, model["heads"])</code> and <code>last = [layer_norm(row) for row in X]</code></div>
</py-cell>

That is a complete GPT in ten lines. It says `b` is most likely after `.mi`, with 6.9%. The least likely symbol has 3.7%. A blind guess is 5% each, so the model knows nothing. A new model *should* look like this. One that starts with strong opinions has a bug or a bad start.

### Step 4: where the numbers are

Count the trained numbers from the sizes alone. Attention has four tables of d rows with d numbers: Q, K, V and O. The feed-forward block has keys and values, each with 4 × d rows of d numbers. Our norms have no trained numbers.

<py-cell id="s4-count" title="Step 4 · 4,080 numbers" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt">
<script type="text/x-python" data-part="starter">
def sizes(vocab, context, d, layers):
    """Trained numbers per part."""
    return {
        "E": vocab * d,
        "P": ____,
        "blocks": layers * (____),
        "U": vocab * d,
    }

parts = sizes(vocab=20, context=12, d=12, layers=2)
print(parts, " in all", sum(parts.values()), " counted in the model:", count(new_gpt()))
</script>
<script type="text/x-python" data-part="solution">
def sizes(vocab, context, d, layers):
    """Trained numbers per part."""
    return {
        "E": vocab * d,
        "P": context * d,
        "blocks": layers * (4 * d * d + 2 * 4 * d * d),
        "U": vocab * d,
    }

parts = sizes(vocab=20, context=12, d=12, layers=2)
print(parts, " in all", sum(parts.values()), " counted in the model:", count(new_gpt()))
</script>
<script type="text/x-python" data-part="check">
_p = sizes(vocab=7, context=5, d=10, layers=3)
assert _p["P"] == 50, f"P has one row per place: with 5 places and d = 10 that is 50. Yours: {_p['P']}."
assert _p["blocks"] != 3 * 800, "Attention is missing: four tables of d × d."
assert _p["blocks"] != 3 * 400, "The feed-forward block is missing: two tables with 4 × d rows of d."
assert _p["blocks"] == 3600, f"One block with d = 10 has 4 × 100 + 2 × 400 = 1,200 numbers, three have 3,600. Yours: {_p['blocks']}."
</script>
<div data-hint>Per block: <code>4 * d * d</code> for attention, and two tables of <code>4 * d * d</code> for feed-forward.</div>
<div data-hint><code>context * d</code> and <code>4 * d * d + 2 * 4 * d * d</code></div>
</py-cell>

**4,080 numbers**, and 3,456 of them, 85%, are in the two blocks. A block has 12 × d² numbers: 1,728 here. So doubling d makes a block *four* times as large, and the number of heads changes nothing.

## Break it

<break-it id="b1">

**Experiment 1: leave out P.** We fill `P` with zeros. Then we compare the last row for `.ami` and `.mai`. Same letters, and both end in `i`. Only the order of the first two differs.

<predict-q id="b1-p" kind="choice">

A model *without* P: when can its last row tell the two texts apart?

- Never. Without P there is no order
- Always. The mask shows the order
- <span data-correct>With one block never, with two blocks yes</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · .ami against .mai" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt">
<script type="text/x-python" data-part="starter">
for layers in (1, 2):
    for places in ("with P", "no P"):
        m = new_gpt(layers=layers)
        if places == "no P":
            m["P"] = [[0.0] * 12 for _ in m["P"]]
        a, b = gpt(m, encode(".ami"))[-1], gpt(m, encode(".mai"))[-1]
        print(f"{layers} block(s), {places:6}: largest difference {max(abs(x - y) for x, y in zip(a, b)):.6f}")
</script>
</py-cell>

<div slot="why">

**One block, no P: 0.000000.** The `i` collects from the same set of letters both times. A weighted sum does not know in which order it was added up.

**Two blocks, no P: 0.009313.** In the first block the `m` of `.ami` has seen the `a`, and the `m` of `.mai` has not. That is the mask at work. So the two `m` rows differ after block 1, and in block 2 the `i` reads that difference. The mask leaks some order into a deep model.

With P the difference is about nine times larger here (0.082511), in an untrained model. P gives the order directly, from the first block on. The practical lesson: "it still learns something" does not prove that your positions arrive. Test it with one block.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a text that is too long.** Our model has room for 12 symbols. We give it 13.

<predict-q id="b2-p" kind="choice">

Which part cannot cope with a 13th symbol?

- Attention: its table of shares has a fixed size
- The feed-forward block
- <span data-correct>Only P: it has no 13th row</span>
- The table U

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · where the limit is" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt">
<script type="text/x-python" data-part="starter">
text = "." + "mi" * 6                                       # 13 symbols
try:
    print(len(gpt(new_gpt(), encode(text))), "rows")
except ValueError as e:
    print("with P:", e)

m = new_gpt()
m["P"] = [[0.0] * 12 for _ in range(100)]                   # 100 empty places
scores = gpt(m, encode("." + "mi" * 49 + "m"))
print("P with 100 rows:", len(scores), "rows of", len(scores[0]), "scores. No other table was touched")
</script>
</py-cell>

<div slot="why">

**Only P.** Q, K, V, O, keys, values and U work on one row at a time. Their sizes contain d, never T. Attention's table of shares is computed new for every text and simply grows.

So the longest text of this model is a decision about one small table. Adding rows makes the code run, but the new rows are untrained: the model never saw a 13th place. Models with [RoPE](#/l/3-transformer/rope) have no such table. They compute the position, and no row runs out. That does not mean that they are *good* at lengths they never saw.

</div>
</break-it>

## In real models

**This is GPT-2's forward pass.** From nanoGPT, with its shape comments, dropout included:

```python
tok_emb = self.transformer.wte(idx) # token embeddings of shape (b, t, n_embd)
pos_emb = self.transformer.wpe(pos) # position embeddings of shape (t, n_embd)
x = self.transformer.drop(tok_emb + pos_emb)
for block in self.transformer.h:
    x = block(x)
x = self.transformer.ln_f(x)
```

`wte` is your E, `wpe` your P, `ln_f` the final norm, and `lm_head` (the next line) your U. The extra `b` is the batch: many texts at once. A block is your Step 2:

```python
x = x + self.attn(self.ln_1(x))
x = x + self.mlp(self.ln_2(x))
```

**What differs from ours**

| | Ours | GPT-2 small |
|---|---|---|
| symbols | 20 letters | 50,257 [tokens](#/l/2-language-models/tokenization-bpe) |
| room for | 12 | 1,024 |
| d, heads, blocks | 12, 3, 2 | 768, 12, 12 |
| activation | ReLU | GELU |
| norm | no trained numbers | a gain and a shift per number |
| biases | none | in every part of a block |
| E and U | two tables | one table, used twice |
| trained numbers | 4,080 | 124,439,808 |

The list has no new *step* in it. Karpathy's microgpt, a complete GPT in one file of plain Python, is our size: d = 16, 4 heads, one block, 4,192 numbers. It uses RMSNorm and also ReLU. The text at the top of the file includes the line: "Everything else is just efficiency."

<figure class="hand-note">
<svg viewBox="0 0 440 178" role="img" aria-label="Crossed out: a bigger GPT has other parts. Same parts, larger numbers: 12, 3, 2 becomes 768, 12, 12.">
  <text x="14" y="36" font-size="20">a bigger GPT needs other parts</text>
  <path class="ink no" d="M10 31 L274 24"/>
  <text x="14" y="84" font-size="20">d 12       heads 3       blocks 2</text>
  <text x="14" y="122" font-size="20">d 768     heads 12     blocks 12</text>
  <path class="ink hl" d="M12 131 Q140 138 290 129"/>
  <text x="14" y="164" font-size="17" class="soft">4,080 numbers  →  124,439,808</text>
</svg>
</figure>

**What to do with this as an engineer**

1. In an unknown model file, look for this skeleton first: a table at the entrance, a loop over blocks, a norm, a table at the exit. Then read the differences.
2. When you only want the next token, compute the scores for the last row alone. nanoGPT does that when it generates: `self.lm_head(x[:, [-1], :])`. With 50,257 symbols this saves real work and memory.
3. Write the shape behind every line of model code. Most wiring mistakes show there. The rest need a test, such as the one in Go deeper.

## Go deeper

### Every number of GPT-2

Can you predict the size of a real model from its config file? The file for GPT-2 small says: `vocab_size` 50257, `n_positions` 1024, `n_embd` 768, `n_layer` 12. Three things are added to your Step 4:

- each output of Q, K, V, O, keys and values has a bias,
- each norm has a gain and a shift, so 2 × d numbers. There are two per block and one at the end,
- U is not stored: the model uses E for it.

<py-cell id="d1-gpt2" title="Exercise · count GPT-2" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt">
<script type="text/x-python" data-part="starter">
def gpt2_count(d, layers, vocab=50257, context=1024):
    attention = 4 * d * d + ____            # four tables, and a bias per output
    neurons = 2 * 4 * d * d + ____          # d -> 4d -> d, and a bias per output of each table
    norms = ____                            # two per block
    return vocab * d + context * d + layers * (attention + neurons + norms) + 2 * d

for name, d, layers in (("small", 768, 12), ("medium", 1024, 24), ("large", 1280, 36), ("xl", 1600, 48)):
    print(f"{name:7} {gpt2_count(d, layers):>13,}")
</script>
<script type="text/x-python" data-part="solution">
def gpt2_count(d, layers, vocab=50257, context=1024):
    attention = 4 * d * d + 4 * d            # four tables, and a bias per output
    neurons = 2 * 4 * d * d + 4 * d + d          # d -> 4d -> d, and a bias per output of each table
    norms = 2 * 2 * d                            # two per block
    return vocab * d + context * d + layers * (attention + neurons + norms) + 2 * d

for name, d, layers in (("small", 768, 12), ("medium", 1024, 24), ("large", 1280, 36), ("xl", 1600, 48)):
    print(f"{name:7} {gpt2_count(d, layers):>13,}")
</script>
<script type="text/x-python" data-part="check">
_got = gpt2_count(768, 12)
_off = (_got - 124439808) / 12 / 768
assert _got == 124439808, f"GPT-2 small has 124,439,808 numbers. You are off by {_off:+g} x d per block. Biases: 4d for attention, 4d + d for feed-forward. Norms: 2 x 2d."
</script>
<div data-hint>A bias belongs to an output. Q, K, V and O have d outputs each. The keys have 4d outputs, the values d.</div>
<div data-hint><code>4 * d</code>, then <code>4 * d + d</code>, then <code>2 * 2 * d</code></div>
</py-cell>

124,439,808 for the small one, and 1,557,611,200 for the largest. nanoGPT's README lists the same models with 124M and 1558M.

Now a small detective story. Table 2 of the GPT-2 paper gives **117M** for the small model. Your count says 124M. Who is wrong? The paper. OpenAI's own repository says so: "our original parameter counts were wrong due to an error". You have just checked a published number with a function of six lines. Do that whenever a size matters to a plan or a bill.

Where are they? The table E alone has 38,597,376 numbers, 31%. P has 786,432. One block has 7,087,872, and twelve make 85,054,464, or 68%.

### One table, used twice

GPT-2 has no U of its own. In OpenAI's code the last step multiplies with `wte`, the table from the entrance. This is [[weight tying|weight-tying]]. There is sense in it. A row of E says "this is what symbol 7 looks like when it comes in". The exit asks "which symbol does this row look like?". The same description can serve both.

It saves vocab × d numbers: another 38.6 million for the small model, which would otherwise have 163 million. For large models with large d the blocks grow with d², the table only with d, and the saving matters less. We keep two tables, as microgpt does, because it is easier to follow in training: with one table, two blames arrive at the same row and must be added.

### A test that needs no trained model

Shapes do not catch everything. A missing mask gives the right shapes and even a *better* training loss, because the model can copy the answer. Here is a property that must hold for every GPT, trained or not: **adding letters at the end must not change the scores of the letters before.**

<py-cell id="d2-prefix" title="Exercise · catch the missing mask" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt">
<script type="text/x-python" data-part="starter">
def prefix_is_stable(run, text):
    """run(ids) gives a row of scores per symbol. True if every shorter text gives the same rows as the full one."""
    full = run(encode(text))
    for n in range(1, len(text)):
        short = run(encode(text[:n]))
        gap = max(abs(a - b) for x, y in zip(____, ____) for a, b in zip(x, y))
        if gap > 1e-9:
            return False
    return True

model = new_gpt()
good = lambda ids: gpt(model, ids)

def no_mask(ids):                                   # the same model, but attention also sees the future
    global hide_future
    keep, hide_future = hide_future, lambda scores: scores
    try:
        return gpt(model, ids)
    finally:
        hide_future = keep

print("with the mask:", prefix_is_stable(good, ".mira"))
print("without:      ", prefix_is_stable(no_mask, ".mira"))
</script>
<script type="text/x-python" data-part="solution">
def prefix_is_stable(run, text):
    """run(ids) gives a row of scores per symbol. True if every shorter text gives the same rows as the full one."""
    full = run(encode(text))
    for n in range(1, len(text)):
        short = run(encode(text[:n]))
        gap = max(abs(a - b) for x, y in zip(short, full[:n]) for a, b in zip(x, y))
        if gap > 1e-9:
            return False
    return True

model = new_gpt()
good = lambda ids: gpt(model, ids)

def no_mask(ids):                                   # the same model, but attention also sees the future
    global hide_future
    keep, hide_future = hide_future, lambda scores: scores
    try:
        return gpt(model, ids)
    finally:
        hide_future = keep

print("with the mask:", prefix_is_stable(good, ".mira"))
print("without:      ", prefix_is_stable(no_mask, ".mira"))
</script>
<script type="text/x-python" data-part="check">
assert prefix_is_stable(good, ".mira"), "The correct model fails your test. Compare row k of the short text with row k of the full one: full[:n], from the start."
assert not prefix_is_stable(no_mask, ".mira"), "Your test lets a model without a mask pass. Compare the short run with the full run, not a run with itself."
_late = lambda ids: [[float(len(ids) > 3 and k == 0)] for k in range(len(ids))]
assert not prefix_is_stable(_late, ".mira"), "A model whose FIRST row changes with the length passes your test. Compare all n rows, not only the last."
</script>
<div data-hint>The short text has n rows. They belong to the first n rows of the full run.</div>
<div data-hint><code>zip(short, full[:n])</code></div>
</py-cell>

This is a [[property test|property-test]]: no expected numbers, only a relation between two runs. It costs milliseconds, needs no training, and finds one of the most expensive bugs there is. The same property is what makes a [KV cache](#/l/7-inference/kv-cache) possible: the rows of old tokens never change, so you can keep them.

### Why the first loss is known before you start

A new model gives every symbol about 1/20. Its [loss](#/l/1-neural-networks/entropy-and-cross-entropy) must then be close to log(20) = 2.996. With 50,257 tokens it is log(50257) = 10.82. Check it before any training. A much higher value means that the scores are too large at the start, so that the model is confidently wrong. A lower one means that it can see the answer.

Two choices in `new_gpt` serve this. U starts small, so the scores start near 0. And `O` and `values`, which write into the row, start smaller than the rest, so that at the start a block changes little. GPT-2 does something similar: the paper scales the weights of residual layers at the start by 1/√N, where N is the number of residual layers.

### What each part costs to run

Per symbol, a block multiplies about once per trained number: 12 × d². Attention adds the comparison of every symbol with all before it, which grows with T². The exit costs vocab × d per row, and here lies a surprise: for GPT-2 small that is 38.6 million multiplications per row, more than five blocks. This is why the scores are computed only for the last row when generating.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Error only for long texts | P has no more rows | Compare T with the rows of P |
| Training loss far too good within minutes | The mask is missing | The prefix test above |
| Loss before training far above log(vocab) | Scores too large: U or the start sizes | Print the loss of the untrained model |
| More blocks change nothing | The loop does not keep the result of the block | Compare the rows before and after |
| Deep model unstable, shallow one fine | The final norm or a norm in the block is missing | Print the typical size after every block |
| Loaded weights, shapes fine, nonsense out | A table is stored as (in, out), not (out, in) | Square tables hide this: compare one row by hand |
| Order of words seems to matter little | P is not added, or added after the blocks | Experiment 1, with one block |

### Harder exercises

1. Write `next_letter_fast(model, ids)`, which computes only the last row of scores. Check it against the full run.
2. Tie E and U in `new_gpt`: `model["U"] = model["E"]`. How many numbers does the model have now? (`count` still says 4,080, because it counts the list twice. The true number is 3,840.)
3. Move the final norm in front of the first block. All shapes fit. Which of the tests in this lesson notice?
4. Replace P by RoPE inside `multi_head`: turn the rows of q and k before the scores. Which experiment of Break it changes its result?

### Interview questions

**Walk me through a GPT's forward pass, with shapes.** Ids `(T)`. A row of the token table plus a row of the position table: `(T, d)`. N blocks, each attention and feed-forward with a norm in front and a plus: still `(T, d)`. A final norm. A matrix to the vocabulary: `(T, vocab)`. Softmax on the last row gives the next token.

**Which parts depend on the length of the text?** Only the learned position table limits it. Attention's score table grows with T². All trained tables of the blocks are independent of T.

**Estimate the parameters of a GPT with d = 1,024 and 24 blocks.** About 12 × d² per block: 12.6 million. Times 24 is 302 million. Plus vocab × d = 51.5 million. About 353 million, close to the exact 354,823,168.

**What is weight tying?** The input embedding table also serves as the output matrix. It saves vocab × d parameters.

**How do you test a transformer before training?** Shapes, the loss near log(vocab), and the prefix test for the mask.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the steps of a GPT from ids to scores, with the shape after each.

<div slot="answer">

Ids `(T)`, E + P `(T, d)`, blocks `(T, d)`, final norm `(T, d)`, U `(T, vocab)`.

</div>
</recall-q>
<recall-q id="r2">

About how many trained numbers does one block have, and what happens when d doubles?

<div slot="answer">

12 × d²: 4 d² for attention and 8 d² for feed-forward. With twice the d it is four times as many.

</div>
</recall-q>
<recall-q id="r3">

How do you find a missing mask without training?

<div slot="answer">

The prefix test: run a text and a shorter beginning of it. The rows they share must have the same scores.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-nanogpt-model,karpathy-microgpt,karpathy-lets-build-gpt,gpt2-paper"></res-list>
