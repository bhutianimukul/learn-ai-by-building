---
id: 5-training/lora
title: LoRA
build: A low-rank adapter on a trained linear layer. You train 56 numbers in place of 192, count them, choose the rank and merge the result.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["weights", "slope-by-nudging"]
widget: lora
sources:
  - Hu et al., LoRA, Low-Rank Adaptation of Large Language Models | https://arxiv.org/abs/2106.09685 | 2021
  - Schulman and others, Thinking Machines Lab, LoRA Without Regret | https://thinkingmachines.ai/blog/lora/ | 2025-09-29
  - Hugging Face PEFT documentation, LoRA | https://huggingface.co/docs/peft/package_reference/lora | opened 2026-12-26
---

You maintain a large library that you did not write. One customer needs two changes. You do not fork the library and copy all of it. You keep a small patch beside it, and you can apply the patch, drop it or ship it. LoRA does this with a trained model: the big matrix of weights stays frozen, and the change lives in two thin matrices beside it.

### What runs on this page

- **One small layer, for real**: 16 numbers in, 12 out, 192 weights. It is trained on a first task and then adapted to a second one, in plain Python on this page.
- **No large model is fine-tuned here**, and no library was run. The tasks are invented matrices, and we chose how much they differ. What happens in large models is quoted from papers and documentation.

## Predict

The layer has 16 inputs and 12 outputs, so 16 × 12 = 192 weights. It has learned task 1: its loss there is 0.0000. Task 2 is different, and there its loss is 1.5479. You freeze all 192 weights and train only two thin matrices next to them. Together they have 56 numbers.

<predict-q id="p-loss" kind="choice">

How far down can the loss on task 2 go?

- To about 1.1: 56 of 192 numbers can do 29% of the work
- To about 0.3: most of it, with a rest that needs all the weights
- <span data-correct>To 0.0000: as low as with all 192</span>

<div slot="reveal">

**To 0.0000.** This works because of the task, not by magic. Task 2 differs from task 1 by *two independent changes*, and two thin matrices of this size can hold exactly two. Later you see what happens with room for only one: the loss stops at 0.3441 and stays there.

</div>
</predict-q>

## Play

The upper left grid shows the change that task 2 needs: each square is one weight, stronger colour means a bigger change, and the two colours are plus and minus. The upper right grid is what the thin pair makes. Below are the thin matrices themselves, and the loss.

1. Move the **training step** from 0 to 150 at rank 1. Do the two upper grids become equal?
2. Set the **rank** to 2 and move the slider again.
3. Set **independent changes** to 4. Which rank do you need now?
4. Look at the share of trained numbers at rank 8. Is it still a saving?

<lora-bench id="bench"></lora-bench>

The player sends one input through your layer: the frozen part, the pair, and the merged version.

<flow-player flow="lora-one-input" input-from="#bench" title="One input through the frozen layer and the pair"></flow-player>

## The idea

### Train the change, not the weights

[[Fine-tuning]] means training an already trained model a little further, on a smaller set of data. In *full* fine-tuning every weight may move. Call the old matrix W and the new one W + Δ. The Δ, "delta", is the change, and it has as many numbers as W.

LoRA stands for low-rank adaptation. It freezes W and writes the change as a product of two thin matrices:

$$\text{output} = W x + \text{scale} \times B\,(A\,x)$$

A has shape (r, 16) and squeezes the 16 inputs down to r numbers. B has shape (12, r) and spreads these r numbers over the 12 outputs. The small number r is the [[rank]]. The pair is called an [[adapter|lora-adapter]].

<figure class="hand-note">
<svg viewBox="0 0 460 210" role="img" aria-label="An input goes two ways. Above, through the big frozen matrix W. Below, through the thin matrix A into 2 numbers, then through B. The two results are added.">
  <text x="10" y="104" font-size="18">x (16)</text>
  <path class="ink" d="M66 92 L108 62 M98 62 L109 61 L105 71"/>
  <path class="ink" d="M66 104 L108 146 M97 143 L109 147 L107 135"/>
  <path class="ink" d="M120 24 L250 22 L251 92 L119 94 Z"/>
  <text x="140" y="64" font-size="18">W, frozen</text>
  <path class="ink hl" d="M120 134 L200 133 L201 158 L119 159 Z"/>
  <text x="152" y="153" font-size="18">A</text>
  <text x="210" y="153" font-size="18">2</text>
  <path class="ink hl" d="M230 118 L256 117 L257 176 L229 177 Z"/>
  <text x="236" y="153" font-size="18">B</text>
  <path class="ink" d="M262 60 L320 92 M309 92 L321 93 L316 82"/>
  <path class="ink" d="M266 146 L320 114 M309 113 L321 113 L316 124"/>
  <text x="330" y="110" font-size="19">+ → y (12)</text>
  <text x="110" y="200" font-size="16" class="soft">only A and B are trained</text>
</svg>
</figure>

### What the rank limits

Everything the pair does passes through r numbers. So the change can consist of at most r independent parts, each of the kind "when the input looks like *this*, push the output *that* way". You met the rank and the saving in [matrices](#/l/1-neural-networks/matrices).

LoRA is a bet: the change that a new task needs is simple, even if the layer is not. The authors write that they "hypothesize that the change in weights during model adaptation also has a low 'intrinsic rank'".

<predict-q id="i-count" kind="number" answer="28" accept="28">

At rank 1, A has 1 × 16 numbers and B has 12 × 1. How many numbers does the pair have?

<div slot="reveal">

16 + 12 = **28**. In general: rank × (inputs + outputs). The whole layer has inputs × outputs.

</div>
</predict-q>

### Start as nothing, end as one matrix

- **The start.** A begins with small random numbers and B with zeros. So B × A is zero, and on day one the adapted layer gives exactly the old outputs. Training starts from the old model and not from a damaged one. With random numbers in both, B × A would not be zero: the adapter would change the outputs before it has learned anything, and training would start from a damaged model.
- **The scale** is α ÷ r, where α ("alpha") is a number you choose once. It keeps the size of the change similar when you try another rank. On this page α is 2.
- **The end.** B × A has the same shape as W. So you can add it to W once and throw the pair away. This is called [[merging|lora-merge]]. The layer is then as fast as before.

Here the comparison with a patch file stops: a patch says which lines it changed. A trained adapter is two blocks of numbers, and nobody can read from them what it does. You have to test it.

## Code along

Already loaded: the trained layer `W`, the tasks `TASK_1` and `TASK_2`, the sizes `IN` (16) and `OUT` (12), `ALPHA`, and small matrix tools. `apply(M, x)` is matrix times vector, `times(P, Q)` is matrix times matrix, and `flip(M)` turns rows into columns.

### Step 1: an adapter that does nothing yet

<py-cell id="s1-start" title="Step 1 · two thin matrices" uses="adapter_lab">
<script type="text/x-python" data-part="starter">
def new_adapter(rank, seed=55):
    A = random_table(____, ____, 0.25, seed)            # rows, columns: takes IN numbers, gives rank numbers
    B = ____                                            # zeros: takes rank numbers, gives OUT numbers
    return A, B

A, B = new_adapter(2)
print("A:", len(A), "x", len(A[0]), "  B:", len(B), "x", len(B[0]))
print("largest number in B x A:", max(abs(v) for row in times(B, A) for v in row))
</script>
<script type="text/x-python" data-part="solution">
def new_adapter(rank, seed=55):
    A = random_table(rank, IN, 0.25, seed)              # rows, columns: takes IN numbers, gives rank numbers
    B = [[0.0] * rank for _ in range(OUT)]              # zeros: takes rank numbers, gives OUT numbers
    return A, B

A, B = new_adapter(2)
print("A:", len(A), "x", len(A[0]), "  B:", len(B), "x", len(B[0]))
print("largest number in B x A:", max(abs(v) for row in times(B, A) for v in row))
</script>
<script type="text/x-python" data-part="check">
_A, _B = new_adapter(3)
assert (len(_A), len(_A[0])) == (3, 16), f"For rank 3, A should be 3 x 16. Yours is {len(_A)} x {len(_A[0])}. It takes 16 inputs, so every row has 16 numbers, and it gives 3."
assert (len(_B), len(_B[0])) == (12, 3), f"For rank 3, B should be 12 x 3. Yours is {len(_B)} x {len(_B[0])}. It gives 12 outputs, so it has 12 rows."
assert all(v == 0 for row in _B for v in row), "B must start at zero. Otherwise the adapter changes the outputs before it has learned anything."
_B[0][0] = 1.0
assert _B[1][0] == 0, "All rows of B are the same list. Build each row on its own, with a list comprehension."
</script>
<div data-hint>A matrix that takes n numbers and gives m has m rows and n columns.</div>
<div data-hint><code>[[0.0] * rank for _ in range(OUT)]</code></div>
</py-cell>

### Step 2: the forward pass

<py-cell id="s2-forward" title="Step 2 · frozen part plus pair" uses="adapter_lab" needs="s1-start">
<script type="text/x-python" data-part="starter">
def forward(x, A, B, scale):
    frozen = apply(W, x)
    added = ____                                        # first A, then B
    return [____ for f, a in zip(frozen, added)]        # add them, with the scale

A, B = new_adapter(2)
x = INPUTS[0]
print("frozen layer:", [round(v, 2) for v in apply(W, x)][:4], "...")
print("with adapter:", [round(v, 2) for v in forward(x, A, B, 1.0)][:4], "...")
</script>
<script type="text/x-python" data-part="solution">
def forward(x, A, B, scale):
    frozen = apply(W, x)
    added = apply(B, apply(A, x))                       # first A, then B
    return [f + scale * a for f, a in zip(frozen, added)]      # add them, with the scale

A, B = new_adapter(2)
x = INPUTS[0]
print("frozen layer:", [round(v, 2) for v in apply(W, x)][:4], "...")
print("with adapter:", [round(v, 2) for v in forward(x, A, B, 1.0)][:4], "...")
</script>
<script type="text/x-python" data-part="check">
_x = [1.0] + [0.0] * 15
_A, _B = [[3.0] + [0.0] * 15], [[2.0]] + [[0.0]] * 11
_y, _w = forward(_x, _A, _B, 0.5), apply(W, _x)
assert len(_y) == 12, f"The output should have 12 numbers. Yours has {len(_y)}. Go through A first, then through B."
assert abs(_y[1] - _w[1]) < 1e-9, "Where the pair adds nothing, the output must be the frozen layer's. Did you leave out f?"
assert abs(_y[0] - _w[0] - 3.0) < 1e-9, f"This pair makes 3 x 2 = 6, and with scale 0.5 it should add 3. Yours adds {_y[0] - _w[0]:.3g}."
</script>
<div data-hint><code>apply(A, x)</code> gives the r numbers in the middle. They are the input of B.</div>
<div data-hint><code>f + scale * a</code></div>
</py-cell>

An untrained adapter changes nothing. Both lines are equal.

### Step 3: count

<py-cell id="s3-count" title="Step 3 · how many numbers are trained" uses="adapter_lab">
<script type="text/x-python" data-part="starter">
def trainable(rank, inputs, outputs):
    return ____                                         # the numbers in A plus the numbers in B

for rank, inputs, outputs in ((1, 16, 12), (2, 16, 12), (8, 16, 12), (8, 768, 768), (8, 4096, 4096)):
    pair, whole = trainable(rank, inputs, outputs), inputs * outputs
    print(f"rank {rank}, {inputs:4} in, {outputs:4} out: {pair:7,} of {whole:10,}  = {100 * pair / whole:.2f}%")
</script>
<script type="text/x-python" data-part="solution">
def trainable(rank, inputs, outputs):
    return rank * (inputs + outputs)                    # the numbers in A plus the numbers in B

for rank, inputs, outputs in ((1, 16, 12), (2, 16, 12), (8, 16, 12), (8, 768, 768), (8, 4096, 4096)):
    pair, whole = trainable(rank, inputs, outputs), inputs * outputs
    print(f"rank {rank}, {inputs:4} in, {outputs:4} out: {pair:7,} of {whole:10,}  = {100 * pair / whole:.2f}%")
</script>
<script type="text/x-python" data-part="check">
assert trainable(1, 5, 3) == 8, f"Rank 1 with 5 inputs and 3 outputs: A has 5 numbers and B has 3, so 8. Yours: {trainable(1, 5, 3)}."
assert trainable(2, 16, 12) == 56, f"Rank 2 with 16 inputs and 12 outputs should give 56. Yours: {trainable(2, 16, 12)}."
</script>
<div data-hint>A is rank × inputs, B is outputs × rank.</div>
<div data-hint><code>rank * (inputs + outputs)</code></div>
</py-cell>

Our toy is too small for a real saving: rank 8 has *more* numbers than the layer, 224 against 192. The saving grows with the matrix. For a layer of 4,096 × 4,096, rank 8 means 65,536 of 16,777,216 numbers: **0.39%**.

### Step 4: train the pair, then merge

`layer_slopes` gives G, the slope of the loss for every weight of the *whole* layer, as in full fine-tuning. We do not move the layer. We pass G on to the pair: B's slopes are G × (A flipped), and A's slopes are (B flipped) × G.

<py-cell id="s4-merge" title="Step 4 · adapt to task 2" uses="adapter_lab" needs="s1-start">
<script type="text/x-python" data-part="starter">
def merge(A, B, scale):
    """One matrix of the old shape that does the work of both."""
    change = times(B, A)
    return [[____ for j in range(IN)] for i in range(OUT)]

def moved(M, slopes, rate):
    return [[m - rate * s for m, s in zip(a, b)] for a, b in zip(M, slopes)]

def adapt(task, rank, steps=150):
    A, B = new_adapter(rank)
    scale = ALPHA / rank
    for _ in range(steps):
        G = layer_slopes(merge(A, B, scale), task)          # 12 x 16, like W
        slope_B = times(G, flip(A))                         # 12 x rank, like B
        slope_A = ____                                      # rank x 16, like A
        A, B = moved(A, slope_A, RATE * scale), moved(B, slope_B, RATE * scale)
    return A, B, scale

A, B, scale = adapt(TASK_2, 2)
print(f"task 2: frozen layer {loss(W, TASK_2):.4f}   merged {loss(merge(A, B, scale), TASK_2):.4f}")
print(f"task 1: frozen layer {loss(W, TASK_1):.4f}   merged {loss(merge(A, B, scale), TASK_1):.4f}")
</script>
<script type="text/x-python" data-part="solution">
def merge(A, B, scale):
    """One matrix of the old shape that does the work of both."""
    change = times(B, A)
    return [[W[i][j] + scale * change[i][j] for j in range(IN)] for i in range(OUT)]

def moved(M, slopes, rate):
    return [[m - rate * s for m, s in zip(a, b)] for a, b in zip(M, slopes)]

def adapt(task, rank, steps=150):
    A, B = new_adapter(rank)
    scale = ALPHA / rank
    for _ in range(steps):
        G = layer_slopes(merge(A, B, scale), task)          # 12 x 16, like W
        slope_B = times(G, flip(A))                         # 12 x rank, like B
        slope_A = times(flip(B), G)                         # rank x 16, like A
        A, B = moved(A, slope_A, RATE * scale), moved(B, slope_B, RATE * scale)
    return A, B, scale

A, B, scale = adapt(TASK_2, 2)
print(f"task 2: frozen layer {loss(W, TASK_2):.4f}   merged {loss(merge(A, B, scale), TASK_2):.4f}")
print(f"task 1: frozen layer {loss(W, TASK_1):.4f}   merged {loss(merge(A, B, scale), TASK_1):.4f}")
</script>
<script type="text/x-python" data-part="check">
_A, _B = [[3.0] + [0.0] * 15], [[2.0]] + [[0.0]] * 11
_M = merge(_A, _B, 0.5)
assert abs(_M[1][1] - W[1][1]) < 1e-9, "Where the change is 0, the merged layer must equal W. Start from W[i][j]."
assert abs(_M[0][0] - W[0][0] - 3) < 1e-9, f"This pair changes one weight by 0.5 x 2 x 3 = 3. Yours changes it by {_M[0][0] - W[0][0]:.3g}. Add scale * change[i][j]."
_a, _b, _s = adapt(TASK_2, 2)
assert (len(_a), len(_a[0])) == (2, 16), f"After training, A is {len(_a)} x {len(_a[0])} and not 2 x 16. The slopes for A must have A's shape: times(flip(B), G)."
assert loss(merge(_a, _b, _s), TASK_2) < 0.001, f"The loss on task 2 should fall to 0.0000. Yours is {loss(merge(_a, _b, _s), TASK_2):.4f}. A's slopes are (B flipped) x G."
</script>
<div data-hint>The merged weight is the old weight plus the scale times the change at the same place.</div>
<div data-hint>B flipped is rank × 12, and G is 12 × 16. Their product has the shape of A.</div>
</py-cell>

On task 2 the loss falls from **1.5479 to 0.0000**, with 56 trained numbers. Now read the last line. The *merged* layer is bad at task 1: 1.5478. The *frozen* layer still has 0.0000, because nobody touched it. As long as you do not merge, taking the adapter away gives you the old model back, exactly.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 180" role="img" aria-label="Before merging: W plus the pair, removable. After merging: one matrix, fast, and the old W is gone unless you kept it.">
  <text x="14" y="32" font-size="18">W + pair</text>
  <text x="14" y="56" font-size="16" class="soft">swap it, drop it</text>
  <path class="ink hl" d="M60 68 L60 98 M52 88 L60 99 L68 88"/>
  <text x="80" y="90" font-size="17">merge</text>
  <text x="14" y="126" font-size="18">one matrix</text>
  <text x="14" y="150" font-size="16" class="soft">fast, and no way back</text>
  <text x="14" y="170" font-size="16" class="soft">unless you kept W</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a rank that is too small.** A new task differs from task 1 by *four* independent changes. The frozen layer has a loss of 1.8898 there. We train pairs of rank 1, 2, 4 and 8, first for 150 steps and then for 300.

<predict-q id="b1-p" kind="choice">

What do more steps do for rank 2?

- They close the gap: it only needs more time
- They halve the loss
- <span data-correct>Nothing: the loss stands still</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · four changes, four ranks" uses="adapter_lab" needs="s4-merge">
<script type="text/x-python" data-part="starter">
four = task_with(4)
print(f"frozen layer: {loss(W, four):.4f}")
for rank in (1, 2, 4, 8):
    short, long = (loss(merge(*adapt(four, rank, steps)), four) for steps in (150, 300))
    print(f"rank {rank} ({rank * (IN + OUT):3} numbers): {short:.4f} after 150 steps, {long:.4f} after 300")
</script>
</py-cell>

<div slot="why">

| Rank | 150 steps | 300 steps |
|---|---|---|
| 1 | 0.7058 | 0.7058 |
| 2 | 0.2570 | 0.2570 |
| 4 | 0.0009 | 0.0000 |
| 8 | 0.0122 | 0.0010 |

Ranks 1 and 2 have a floor. They took the biggest changes and have no room for the rest. No learning rate, no patience and no further data will help. Rank 4 fits. Rank 8 has room to spare, and here it is only slower.

In a real run you do not know the number of changes. The sign is this picture: the loss gets flat **above** the loss of a higher rank, and more steps change nothing. So compare two ranks before you buy more steps. Do not count on a clear floor: the 2025 study reports that on data sets too large for the adapter, the loss does not stop at a distinct floor. LoRA just learns less efficiently.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: merged, and still switched on.** A deploy script merges the adapter into the weights. The server's settings still say "load the adapter", so it is added once more at every request. On task 2 the correct merge has a loss of 0.0000, and the frozen layer without any adapter has 1.5479.

<predict-q id="b2-p" kind="choice">

What is the loss when the change is applied twice?

- 0.0000: the layer already knows task 2
- About 0.4: a bit too much of a good thing
- <span data-correct>About 1.55: as bad as with no adapter at all</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the same change, twice" uses="adapter_lab" needs="s4-merge">
<script type="text/x-python" data-part="starter">
A, B, scale = adapt(TASK_2, 2)
merged = merge(A, B, scale)
extra = times(B, A)
twice = [[m + scale * e for m, e in zip(a, b)] for a, b in zip(merged, extra)]

for name, layer in (("no adapter", W), ("merged once", merged), ("merged and still on", twice)):
    print(f"{name:20} loss {loss(layer, TASK_2):.4f}")
</script>
</py-cell>

<div slot="why">

The loss is **1.5478**, as bad as without the adapter (1.5479). Without it you miss the target by the whole change. With it twice you overshoot by the whole change. The distance is equal.

No error is raised, since all shapes fit. A quick check that the output "looks different from the base model" passes too. Only a test on the task finds it. So compare the merged model with the unmerged one on the same few inputs before you ship: they must agree up to rounding. In our script the largest difference is below 0.000000000001.

</div>
</break-it>

## In real models

<right-now checked="2026-12-26">

**What the sources say.** <claim-tag kind="documented"></claim-tag>

| | |
|---|---|
| Paper, GPT-3 with 175 billion weights | Rank 4 on two kinds of matrices: the checkpoint shrinks "from 350GB to 35MB" |
| Same, memory in training | "from 1.2TB to 350GB" |
| Same, 100 adapted models | About 354 GB in place of 35 TB |
| PEFT, Hugging Face's library, defaults | `r = 8`, `lora_alpha = 8`, A random and B zero |

Sources: [LoRA paper, sections 4 and 7](https://arxiv.org/abs/2106.09685) · [PEFT](https://huggingface.co/docs/peft/package_reference/lora)

</right-now>

- **The memory is the main reason.** While training, every trained weight needs a slope and [AdamW's two numbers](#/l/5-training/adamw). Frozen weights need neither. The frozen weights themselves must still be loaded: 350 GB is still 350 GB.
- **Which layers?** The paper adapted the attention matrices only. A 2025 study by Thinking Machines Lab got better results with all layers, and reports that attention-only LoRA did worse even with the same number of trained weights.
- **How small can the rank be?** In the paper, rank 1 was enough on two test sets when two kinds of matrices were adapted. The authors call it a surprise. That is their result for those tasks, not a rule.
- **Where it falls behind.** The 2025 study: when a data set is larger than the adapter can hold, LoRA does worse than full fine-tuning. For the smaller sets that are typical after pretraining, it found the two similar.

**What to do with this as an engineer**

1. First ask whether you need to train at all: [Should you fine-tune?](#/l/5-training/should-you-fine-tune)
2. Start with a small rank on all linear layers, then double it once. If the loss does not get better, the rank was not the limit.
3. Store the adapter with the exact name and version of its base model. An adapter on another base is a patch on the wrong release.
4. Merge when one adapter serves all traffic. Keep it apart when many customers share one base.

## Go deeper

### Where the two slopes come from

The effective layer is M = W + s·B·A, with s for the scale. Backpropagation gives G, the slope of the loss for each number of M. One weight of M is

$$M_{ij} = W_{ij} + s \sum_k B_{ik} A_{kj}$$

Nudge one number of B, say $B_{ik}$. It touches row i of M, and each $M_{ij}$ moves by $s A_{kj}$. Add up the effects on the loss: $s \sum_j G_{ij} A_{kj}$. That is row i of G times row k of A, so all of B's slopes together are $s\,G A^T$. In the same way A's slopes are $s\,B^T G$. The small T means flipped. In the cell, the factor s is inside `RATE * scale`.

Two things follow:

- **At the first step only B learns.** B is zero, so A's slopes $B^T G$ are zero. B's slopes are not, since A is random. After one step B is no longer zero, and A starts to move.
- **Both at zero would never learn.** Then both slopes are zero for ever. The script tried it: after 150 steps the loss is still 1.5479. This is the exception that you met in [weight initialisation](#/l/1-neural-networks/weight-initialisation).

A real library never builds the full G or the merged M in training. It passes the blame through B and then through A, with vectors. The result is the same and the memory much smaller.

### How the scale and the rank work together

The scale α ÷ r shrinks the sum when there are more parts in it. The paper sets α to the first rank it tries and does not tune it further, and says that with Adam, tuning α is roughly the same as tuning the learning rate. PEFT offers another rule, α ÷ √r, under the name `use_rslora`, to make high ranks learn better.

The learning rate is not the one from full fine-tuning. The 2025 study found the best rate for LoRA to be about ten times that for full fine-tuning in its runs. (Our toy uses a lower rate for the pair. It has one layer and plain gradient descent, so do not transfer the number.)

### Exercise: how many changes are in a fine-tune?

You can measure what rank a change needs, if you have done a full fine-tune once. Take Δ = new weights − old weights and split it into independent parts, the biggest first. The size of each part is called a [[singular value|singular-value]].

To find the biggest part, start with any input direction v, send it through Δ and back again, and rescale it to length 1. Each round trip stretches v most along the strongest direction. After some rounds only that direction is left. Then subtract this part and repeat.

<py-cell id="d1-sizes" title="Harder 1 · the sizes of the parts" uses="adapter_lab">
<script type="text/x-python" data-part="starter">
import math

def strongest(D, rounds=60):
    """The biggest part of D: its size, its output direction u and its input direction v."""
    v = [1.0] * len(D[0])
    for _ in range(rounds):
        v = ____                                            # through D, and back through D flipped
        length = math.sqrt(sum(x * x for x in v))
        v = [x / length for x in v]
    u = apply(D, v)
    size = math.sqrt(sum(x * x for x in u))
    return size, [x / size for x in u], v

def sizes(D, how_many):
    found = []
    for _ in range(how_many):
        size, u, v = strongest(D)
        found.append(round(size, 2))
        D = [[____ for d, b in zip(row, v)] for row, a in zip(D, u)]      # take this part away
    return found

for name, task, how_many in (("task 2", TASK_2, 3), ("8 changes", task_with(8), 8)):
    tuned = train_layer(W, task)                            # full fine-tuning
    print(name, sizes([[t - w for t, w in zip(a, b)] for a, b in zip(tuned, W)], how_many))
</script>
<script type="text/x-python" data-part="solution">
import math

def strongest(D, rounds=60):
    """The biggest part of D: its size, its output direction u and its input direction v."""
    v = [1.0] * len(D[0])
    for _ in range(rounds):
        v = apply(flip(D), apply(D, v))                     # through D, and back through D flipped
        length = math.sqrt(sum(x * x for x in v))
        v = [x / length for x in v]
    u = apply(D, v)
    size = math.sqrt(sum(x * x for x in u))
    return size, [x / size for x in u], v

def sizes(D, how_many):
    found = []
    for _ in range(how_many):
        size, u, v = strongest(D)
        found.append(round(size, 2))
        D = [[d - size * a * b for d, b in zip(row, v)] for row, a in zip(D, u)]      # take this part away
    return found

for name, task, how_many in (("task 2", TASK_2, 3), ("8 changes", task_with(8), 8)):
    tuned = train_layer(W, task)                            # full fine-tuning
    print(name, sizes([[t - w for t, w in zip(a, b)] for a, b in zip(tuned, W)], how_many))
</script>
<script type="text/x-python" data-part="check">
_s, _u, _v = strongest([[3.0, 0.0], [0.0, 1.0]])
assert abs(_s - 3) < 1e-6, f"The biggest part of [[3, 0], [0, 1]] has size 3. Yours: {_s:.4g}. One round trip is apply(flip(D), apply(D, v))."
_s = strongest([[0.0, 0.0, 2.0], [1.0, 0.0, 0.0]])[0]
assert abs(_s - 2) < 1e-6, f"The biggest part of [[0, 0, 2], [1, 0, 0]] has size 2. Yours: {_s:.4g}. v must come back through flip(D): apply(flip(D), apply(D, v))."
_d = sizes([[3.0, 0.0], [0.0, 1.0]], 2)
assert _d == [3.0, 1.0], f"The two parts of [[3, 0], [0, 1]] have sizes 3 and 1. Yours: {_d}. Subtract size * a * b from every number before the next search."
</script>
<div data-hint>First <code>apply(D, v)</code>, then the same tool with <code>flip(D)</code>.</div>
<div data-hint>One part is the table of all products size × u × v, so subtract <code>size * a * b</code>.</div>
</py-cell>

Task 2 gives **3.68, 2.21 and 0.0**: two parts, and rank 2 is enough. The task with eight changes gives 3.80, 2.30, 1.68, 0.84, 0.67, 0.49, 0.20 and 0.16. There is no clean cut in it. Rank 4 would leave the last four, and whether they matter is a question for your test set and not for this list.

That is the realistic case. We built our changes with a fixed rank; a real change is not so tidy, and "low rank" means that the sizes fall quickly.

### Exercise: one base, many customers

Without merging, one server can hold one base model and many adapters. The expensive part is shared, and each request picks its own pair.

<py-cell id="d2-many" title="Harder 2 · a batch with mixed adapters" uses="adapter_lab" needs="s2-forward,s4-merge">
<script type="text/x-python" data-part="starter">
def serve(requests, adapters):
    """requests: a list of (input, name). An unknown name must fail. None means the base model."""
    answers = []
    for x, name in requests:
        if name is None:
            answers.append(____)
        else:
            A, B, scale = ____
            answers.append(forward(x, A, B, scale))
    return answers

adapters = {"team-a": adapt(TASK_2, 2), "team-b": adapt(task_with(1), 1)}
x = INPUTS[3]
for name, y in zip((None, "team-a", "team-b"), serve([(x, None), (x, "team-a"), (x, "team-b")], adapters)):
    print(f"{str(name):7}", [round(v, 2) for v in y[:4]], "...")

customers, rank = 100, 2
print("numbers with 100 adapters:", ____)                   # one base layer, and a pair for each customer
print("numbers with 100 layers:  ", customers * IN * OUT)
</script>
<script type="text/x-python" data-part="solution">
def serve(requests, adapters):
    """requests: a list of (input, name). An unknown name must fail. None means the base model."""
    answers = []
    for x, name in requests:
        if name is None:
            answers.append(apply(W, x))
        else:
            A, B, scale = adapters[name]
            answers.append(forward(x, A, B, scale))
    return answers

adapters = {"team-a": adapt(TASK_2, 2), "team-b": adapt(task_with(1), 1)}
x = INPUTS[3]
for name, y in zip((None, "team-a", "team-b"), serve([(x, None), (x, "team-a"), (x, "team-b")], adapters)):
    print(f"{str(name):7}", [round(v, 2) for v in y[:4]], "...")

customers, rank = 100, 2
print("numbers with 100 adapters:", IN * OUT + customers * rank * (IN + OUT))      # one base layer, and a pair for each customer
print("numbers with 100 layers:  ", customers * IN * OUT)
</script>
<script type="text/x-python" data-part="check">
_x = INPUTS[7]
_base, _a = serve([(_x, None), (_x, "team-a")], adapters)
assert max(abs(p - q) for p, q in zip(_base, apply(W, _x))) < 1e-9, "Without an adapter, the answer must be the frozen layer's: apply(W, x)."
assert max(abs(p - q) for p, q in zip(_a, apply(TASK_2, _x))) < 0.05, "team-a should get the answers of task 2. Take the pair and the scale from adapters[name]."
try:
    serve([(_x, "team-z")], adapters)
except KeyError:
    pass
else:
    raise AssertionError("An unknown customer got an answer. Use adapters[name], which fails, and not .get with a default.")
</script>
<div data-hint>The base answer needs no pair: <code>apply(W, x)</code>.</div>
<div data-hint>One base is <code>IN * OUT</code>, and each pair is <code>rank * (IN + OUT)</code>.</div>
</py-cell>

**5,792 numbers in place of 19,200**, even for this tiny layer. Look at the unknown name: a silent fallback to the base model would answer with the wrong behaviour and no alarm.

The paper names the price: if you merge, it is "not straightforward to batch inputs to different tasks" in one pass, and if you do not merge, each request does a little extra work.

### What LoRA does not save

- **Loading.** The frozen weights are read in every forward pass, so they must fit. Storing them in fewer bits is the next idea: [QLoRA](#/l/5-training/qlora).
- **The time of a forward pass.** The whole model still runs, and the pair on top.
- **Bad data.** A small adapter learns wrong labels just as faithfully.
- **Forgetting, after a merge.** Ours went from 0.0000 to 1.5478 on task 1. A real merged model can lose old abilities too. Test the old tasks as well as the new one.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| Adapter and not full fine-tuning | Far fewer trained numbers, a small file, the base stays intact | A ceiling on how much can change |
| A higher rank | More room | More numbers. At rank 2,048 a pair for a 4,096 × 4,096 layer is as big as the layer |
| Merged | No extra work per request | One model per adapter, no quick removal |
| Not merged | Many adapters on one base, removal in a second | A little extra work, and one more setting to get wrong |

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| The adapted model behaves exactly like the base | The adapter was not loaded, or B is still zero | Print the largest number of B × A |
| The output is wrong from the first step on | B did not start at zero | Compare with the base before training: must be equal |
| The loss does not move at all | A and B both zero, or the wrong weights are frozen | List the trained weights with their count |
| Good in training, bad after the deploy | Merged with another scale, or merged and still switched on | Compare merged and unmerged outputs on ten inputs |
| It stops at a floor | Rank too small, or too few layers adapted | Double the rank once |
| Strange answers with a "matching" adapter | Trained on another version of the base | Store and compare the base's hash |

In PEFT, `merge_and_unload()` returns the merged model and does not change the old one in place, so assign its result. `merge_adapter()` and `unmerge_adapter()` keep the pair. We read this in the documentation and did not run it.

### Harder exercises

1. Write `unmerge(M, A, B, scale)` and check that merging and unmerging gives W back up to rounding. Then round all weights to two decimals after each merge, repeat ten times and look at the drift.
2. In `adapt`, freeze A at its random start and train only B. Which losses do you get on task 2 for ranks 2, 4 and 8? Explain them with the narrow middle.
3. Merge the adapters of two tasks into one layer, each with half its scale. Test it on both tasks.

### Interview questions

**Explain LoRA in a minute.**
Freeze the trained matrix W. Add a product B × A beside it, where A squeezes the input to r numbers and B spreads them to the output. Train only A and B. B starts at zero, so training starts from the old model. Afterwards you can add the product into W, and serving costs the same as before.

**How many weights do you train?**
rank × (inputs + outputs) for each adapted matrix. For 4,096 × 4,096 at rank 8 it is 65,536 of 16.8 million, 0.39%. Memory for slopes and optimiser shrinks by the same factor, the frozen weights stay.

**How do you choose the rank?**
Start small and double it once. If the loss improves clearly, the old rank was a limit. A floor that more steps do not move is the sign of a rank that is too small. Then judge on held-out examples of the task.

**When would you not use it?**
When the change is large: a 2025 study found LoRA behind full fine-tuning once the data exceed what the adapter can hold. And when a prompt or retrieval solves the problem without training.

**Merge or not?**
Merge for one adapter with all the traffic. Keep apart for many adapters on one base, or when you want to switch one off quickly. In both cases compare the two on fixed inputs, and make sure that it is applied exactly once.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Write the LoRA forward pass and say which parts are trained and how they start.

<div slot="answer">

W·x + scale × B·(A·x). W is frozen. A starts with small random numbers, B with zeros, so the adapter adds nothing at first. Scale is α ÷ r.

</div>
</recall-q>
<recall-q id="r2">

How many numbers does an adapter of rank r have, and what does r limit?

<div slot="answer">

r × (inputs + outputs). The change can have at most r independent parts. If the task needs more, the loss stops at a floor that more steps do not lower.

</div>
</recall-q>
<recall-q id="r3">

What does merging gain and cost, and which mistake do you test for?

<div slot="answer">

It adds scale × B × A into W once, so serving has no extra work. You lose quick removal and sharing one base. Test that the change is applied exactly once: applied twice, our loss was as bad as with no adapter.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="hu-lora,thinking-machines-lora,peft-lora"></res-list>
