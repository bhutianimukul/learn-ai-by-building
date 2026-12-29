---
id: 7-inference/quantization
title: Quantization
build: 8-bit and 4-bit weights from scratch. You turn a trained GPT's numbers into small integers, pack two into a byte, and measure what it costs in quality.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["model-size-and-memory"]
widget: quantization
sources:
  - Jacob et al., Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference | https://arxiv.org/abs/1712.05877 | 2017
  - llama.cpp, quantize README | https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md | opened 2026-12-26
  - Hugging Face Hub docs, GGUF | https://huggingface.co/docs/hub/gguf | opened 2026-12-26
  - llama.cpp pull request 1684, k-quants | https://github.com/ggml-org/llama.cpp/pull/1684 | 2023
  - Dettmers et al., LLM.int8() | https://arxiv.org/abs/2208.07339 | 2022
  - Frantar et al., GPTQ | https://arxiv.org/abs/2210.17323 | 2022
---

[Prefill and decode](#/l/7-inference/prefill-and-decode) left you with a bill: for each new token, all weights travel from memory. You cannot skip the trip. You can make the luggage smaller.

[[Quantization]] stores each weight in fewer bits. You have met the labels, such as `Q4_K_M`, in [Follow an AI conversation](#/l/0-start/follow-an-ai-conversation). Now you write the thing behind them, and find out what it breaks.

### What runs on this page

- **Eight weights invented by hand**, so that you can check every step.
- **A trained GPT with 4,080 weights**, the small one of [module 3](#/l/3-transformer/assembling-a-gpt). It writes made-up names, letter by letter. Its quality is its [[loss]] on names it never saw: lower is better. Guessing evenly among its 20 symbols gives 3.00.
- **The best-case calculator** for Mistral 7B on an H100 from the last lessons. That model does not run here.
- Measured speeds and scores of real models come from llama.cpp's own pages, with the date.

## Predict

A Llama 3.1 8B file is stored with 16 bits per weight. Somebody converts it to about 4.9 bits. llama.cpp, a program that runs such files, prints a speed table for both.

<predict-q id="p-speed" kind="choice">

What happened to the speed of *writing* an answer, and of *reading* the prompt?

- Both became about three times faster
- Both became slower, because the numbers must be unpacked
- <span data-correct>Writing became 2.5 times faster. Reading did not gain</span>

<div slot="reveal">

**Writing: from 29 to 72 tokens a second. Reading: from 923 to 822.**

Writing waits for the weights to arrive, so smaller weights help. Reading a long prompt waits for the arithmetic, and that did not get less. (llama.cpp's table, 26 December 2026.)

</div>
</predict-q>

## Play

Eight weights on a line. The ticks are the only values that the stored form can express. Each weight moves to the nearest tick.

1. Go from 8 bits down to 2. When can you see the difference? How many weights become 0?
2. Back to 4 bits. Drag the largest weight from −1.4 to −14. Watch the other seven.
3. Now press **One scale for each 4**. Who is saved?

<round-board id="rboard"></round-board>

<flow-player flow="weight-to-code" input-from="#rboard" title="One weight becomes a small integer, and comes back"></flow-player>

## The idea

### A ruler with few marks

A weight in 16 bits can take many thousands of values. With 4 bits there are 16 patterns. So we lay a ruler over the weights and keep only the number of the nearest mark.

- The **[[scale|quantization-scale]]** is the distance between two marks.
- The **code** is the number of the mark: a small integer.

code = round(weight / scale)     weight, roughly = code × scale

With 4 bits we use the codes −7 to 7. The largest weight should just fit. If it has the size 1.4, the scale is 1.4 / 7 = 0.2. Then 0.82 becomes the code 4, and comes back as 0.8.

The error is at most half a mark, here 0.1. It does not depend on the weight. For 0.82 an error of 0.02 is nothing. For the weight 0.06 the whole weight is lost: its code is 0.

<figure class="hand-note">
<svg viewBox="0 0 440 206" role="img" aria-label="A ruler with marks 0.2 apart. The weight 0.82 goes to mark 4 and comes back as 0.8.">
  <path class="ink" d="M24 92 L416 92 M40 82 v20 M112 82 v20 M184 82 v20 M256 82 v20 M328 82 v20 M400 82 v20"/>
  <text x="32" y="126" font-size="18">0</text>
  <text x="104" y="126" font-size="18">1</text>
  <text x="176" y="126" font-size="18">2</text>
  <text x="248" y="126" font-size="18">3</text>
  <text x="320" y="126" font-size="18">4</text>
  <text x="392" y="126" font-size="18">5</text>
  <text x="300" y="36" font-size="19">0.82</text>
  <path class="ink hl" d="M335 44 L329 74 M322 65 L328 77 L337 67"/>
  <text x="24" y="166" font-size="18">store 4, and once for all: scale 0.2</text>
  <text x="24" y="194" font-size="17" class="soft">4 × 0.2 = 0.8. close enough?</text>
</svg>
</figure>

It is like storing money in whole cents instead of floats, with one difference: here you choose the size of the cent, and one large number makes it larger for everybody.

### One ruler for how many weights?

The scale must be stored too. One scale for a whole table costs nothing, but then the largest weight of the table decides for all. One scale for each small **group** costs a few bits, and an outlier hurts only its neighbours. You measure both.

## Code along

Four steps.

### Step 1: there and back

<py-cell id="s1-codes" title="Step 1 · weights to codes" uses="round_weights">
<script type="text/x-python" data-part="starter">
def to_codes(weights, bits):
    """(small integers, the scale)"""
    top = 2 ** (bits - 1) - 1                    # the largest code: 7 for 4 bits, 127 for 8
    scale = ____                                 # the largest weight, plus or minus, must get the code `top`
    return [round(w / scale) for w in weights], scale

def to_weights(codes, scale):
    return [____ for code in codes]

print("weights:     ", WEIGHTS_BY_HAND)
for bits in (8, 4, 2):
    codes, scale = to_codes(WEIGHTS_BY_HAND, bits)
    back = to_weights(codes, scale)
    worst = max(abs(a - b) for a, b in zip(WEIGHTS_BY_HAND, back))
    print(f"{bits} bits: codes {codes}, scale {scale:.3f}, worst error {worst:.3f}")
</script>
<script type="text/x-python" data-part="solution">
def to_codes(weights, bits):
    """(small integers, the scale)"""
    top = 2 ** (bits - 1) - 1                    # the largest code: 7 for 4 bits, 127 for 8
    scale = max(abs(w) for w in weights) / top                                 # the largest weight, plus or minus, must get the code `top`
    return [round(w / scale) for w in weights], scale

def to_weights(codes, scale):
    return [code * scale for code in codes]

print("weights:     ", WEIGHTS_BY_HAND)
for bits in (8, 4, 2):
    codes, scale = to_codes(WEIGHTS_BY_HAND, bits)
    back = to_weights(codes, scale)
    worst = max(abs(a - b) for a, b in zip(WEIGHTS_BY_HAND, back))
    print(f"{bits} bits: codes {codes}, scale {scale:.3f}, worst error {worst:.3f}")
</script>
<script type="text/x-python" data-part="check">
_c, _s = to_codes([0.5, -1.4], 4)
assert max(map(abs, _c)) <= 7, f"The code {max(_c, key=abs)} does not fit into 4 bits. -1.4 is the largest weight by size: use abs()."
assert abs(_s - 0.2) < 1e-9, f"For a largest size of 1.4 and 4 bits the scale is 1.4 / 7 = 0.2. Yours: {_s:.3f}."
_b = to_weights([4, -7], 0.2)
assert abs(_b[0] - 0.8) < 1e-9 and abs(_b[1] + 1.4) < 1e-9, f"The codes 4 and -7 at scale 0.2 are 0.8 and -1.4. Yours: {_b}."
</script>
<div data-hint>The largest weight by size is <code>max(abs(w) for w in weights)</code>. It should land on <code>top</code>.</div>
<div data-hint>Divide it by <code>top</code>. The way back is <code>code * scale</code>.</div>
</py-cell>

At 8 bits the worst error is 0.005. At 4 bits it is 0.090. At 2 bits only the codes −1, 0 and 1 are left, and five of the eight weights become 0.

### Step 2: two weights in one byte

A Python list of small integers is not small. The saving is real only when the bits lie side by side. The smallest thing you can address is a byte, so two 4-bit codes share one.

<py-cell id="s2-pack" title="Step 2 · pack the codes" uses="round_weights,two_phases">
<script type="text/x-python" data-part="starter">
def pack(codes):
    """4-bit codes from -7 to 7, two in each byte. The first one goes into the lower half."""
    out = bytearray()
    for first, second in zip(codes[::2], codes[1::2]):
        low, high = first + 8, second + 8                # now 1 to 15: no minus signs
        out.append(____)
    return bytes(out)

def unpack(data):
    return [half - 8 for byte in data for half in (byte & 15, byte >> 4)]

codes, _ = quantize(WEIGHTS_BY_HAND, 4)
data = pack(codes)
print(codes, "->", data.hex(" "), "->", unpack(data))

for name, bits in (("16 bits", 16), ("8 bits, a scale for each 32", bits_per_weight(8, 32)), ("4 bits, a scale for each 32", bits_per_weight(4, 32))):
    print(f"{name:28} {bits:5.2f} bits a weight, Mistral 7B: {MISTRAL['weights'] * bits / 8 / 1e9:5.2f} GB")
</script>
<script type="text/x-python" data-part="solution">
def pack(codes):
    """4-bit codes from -7 to 7, two in each byte. The first one goes into the lower half."""
    out = bytearray()
    for first, second in zip(codes[::2], codes[1::2]):
        low, high = first + 8, second + 8                # now 1 to 15: no minus signs
        out.append(low | high << 4)
    return bytes(out)

def unpack(data):
    return [half - 8 for byte in data for half in (byte & 15, byte >> 4)]

codes, _ = quantize(WEIGHTS_BY_HAND, 4)
data = pack(codes)
print(codes, "->", data.hex(" "), "->", unpack(data))

for name, bits in (("16 bits", 16), ("8 bits, a scale for each 32", bits_per_weight(8, 32)), ("4 bits, a scale for each 32", bits_per_weight(4, 32))):
    print(f"{name:28} {bits:5.2f} bits a weight, Mistral 7B: {MISTRAL['weights'] * bits / 8 / 1e9:5.2f} GB")
</script>
<script type="text/x-python" data-part="check">
_d = pack([1, -7, 7, 0])
assert len(_d) == 2, f"Four codes fit into 2 bytes. Yours: {len(_d)}."
assert unpack(_d) != [-7, 1, 0, 7], "The halves are the wrong way round: the first code belongs into the lower half."
assert unpack(_d) == [1, -7, 7, 0], f"[1, -7, 7, 0] comes back as {unpack(_d)}. Shift one half up by 4 bits, then join the two."
</script>
<div data-hint><code>unpack</code> shows where it looks: the lower half with <code>&amp; 15</code>, the upper half with <code>&gt;&gt; 4</code>.</div>
<div data-hint><code>low | high &lt;&lt; 4</code></div>
</py-cell>

Eight weights in four bytes. "4-bit" is a little more than 4: with one 16-bit scale for every 32 weights it is **4.5 bits**. Mistral 7B shrinks from 14.48 to 4.07 GB.

This is close to a real format. llama.cpp's `Q4_0` stores exactly this block: one 16-bit scale and 16 bytes for 32 weights. (It uses the code −8 as well.)

### Step 3: does the model notice?

An error in a weight is not yet an error in an answer. So round *all* 4,080 weights of the trained GPT and ask it about 30 names that it never saw.

<py-cell id="s3-model" title="Step 3 · a rounded GPT" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt,micro_gpt_weights,round_weights">
<script type="text/x-python" data-part="setup">
import copy
model, names = trained_gpt(), HELD[:30]
</script>
<script type="text/x-python" data-part="starter">
def rounded_copy(model, bits, group=None):
    """group=None: one scale for a whole table. group=12: one for every 12 weights, a row of our tables."""
    small = copy.deepcopy(model)
    for table in tables(small):
        wide = len(table[0])
        flat = [w for row in table for w in row]
        codes, scales = ____                             # quantize(numbers, bits, group)
        flat = ____                                      # restore(codes, scales, group)
        table[:] = [flat[i:i + wide] for i in range(0, len(flat), wide)]
    return small

print(f"as trained: loss {names_loss(model, names):.3f}")
for bits in (8, 4, 3, 2):
    a, b = (names_loss(rounded_copy(model, bits, group), names) for group in (None, 12))
    print(f"{bits} bits: {a:.3f} with a scale per table, {b:.3f} with a scale per row")
</script>
<script type="text/x-python" data-part="solution">
def rounded_copy(model, bits, group=None):
    """group=None: one scale for a whole table. group=12: one for every 12 weights, a row of our tables."""
    small = copy.deepcopy(model)
    for table in tables(small):
        wide = len(table[0])
        flat = [w for row in table for w in row]
        codes, scales = quantize(flat, bits, group)                             # quantize(numbers, bits, group)
        flat = restore(codes, scales, group)                                      # restore(codes, scales, group)
        table[:] = [flat[i:i + wide] for i in range(0, len(flat), wide)]
    return small

print(f"as trained: loss {names_loss(model, names):.3f}")
for bits in (8, 4, 3, 2):
    a, b = (names_loss(rounded_copy(model, bits, group), names) for group in (None, 12))
    print(f"{bits} bits: {a:.3f} with a scale per table, {b:.3f} with a scale per row")
</script>
<script type="text/x-python" data-part="check">
_near = lambda a, b: all(abs(x - y) < 1e-9 for s, t in zip(tables(a), tables(b)) for r, q in zip(s, t) for x, y in zip(r, q))
_got, _want = rounded_copy(model, 4, 12), round_model(model, 4, 12)
assert not _near(_got, model), "Nothing changed. The weights must go to codes and back."
assert not _near(_got, round_model(model, 4)), "You asked for a scale per row and used one per table. Hand `group` to quantize."
assert _near(rounded_copy(model, 4), round_model(model, 4)), "With one scale per table the weights come back wrong."
assert _near(_got, _want), "With a scale per row the weights come back wrong. restore needs the same `group` as quantize."
</script>
<div data-hint>Both functions are supplied. They must cut the list into the same groups.</div>
<div data-hint><code>quantize(flat, bits, group)</code> and <code>restore(codes, scales, group)</code></div>
</py-cell>

Thirty names are a small sample. The script of this lesson uses all 200:

| Bits | One scale per table | One scale per row |
|---|---|---|
| as trained | 1.642 | 1.642 |
| 8 | 1.642 | 1.642 |
| 4 | 1.712 | 1.649 |
| 3 | 1.936 | 1.710 |
| 2 | 3.188 | 3.147 |

It is not a slope, it is a **cliff**. 8 bits cost nothing that we can see. 4 bits with a scale per row cost very little. At 2 bits the model is worse than guessing (3.00).

One warning about our own numbers. This model was stored for the page with 62 levels per table, about 6 bits. That cost 0.002 of loss. So "8 bits are free" is no surprise here. The other rows are the real test.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="Loss against bits: flat from 8 to 4 bits, a little higher at 3, very high at 2.">
  <path class="ink" d="M36 14 L34 140 L284 142"/>
  <path class="ink hl" d="M46 128 L118 128 L178 125 L214 116 L250 28"/>
  <text x="40" y="164" font-size="17">8</text>
  <text x="172" y="164" font-size="17">4</text>
  <text x="208" y="164" font-size="17">3</text>
  <text x="244" y="164" font-size="17">2 bits</text>
  <text x="52" y="60" font-size="17">loss: a cliff</text>
  <text x="14" y="186" font-size="16" class="soft">our 4,080 weights</text>
</svg>
</figure>

### Step 4: what gets faster?

Back to the calculator. A pass takes as long as the slower of two things: the arithmetic, or bringing all weights from memory. Which entry of the model changes?

<py-cell id="s4-speed" title="Step 4 · smaller luggage" uses="two_phases">
<script type="text/x-python" data-part="starter">
def with_bits(model, bits):
    """The same model, stored with `bits` per weight."""
    return {**model, ____: ____}

print(MISTRAL)
for bits in (16, 8.5, 4.5):
    small = with_bits(MISTRAL, bits)
    read, write = pass_ms(1000, small), pass_ms(1, small)
    print(f"{bits:4} bits: reading 1,000 tokens {read:5.2f} ms, writing one {write:4.2f} ms")
</script>
<script type="text/x-python" data-part="solution">
def with_bits(model, bits):
    """The same model, stored with `bits` per weight."""
    return {**model, "bytes_per_weight": bits / 8}

print(MISTRAL)
for bits in (16, 8.5, 4.5):
    small = with_bits(MISTRAL, bits)
    read, write = pass_ms(1000, small), pass_ms(1, small)
    print(f"{bits:4} bits: reading 1,000 tokens {read:5.2f} ms, writing one {write:4.2f} ms")
</script>
<script type="text/x-python" data-part="check">
_m = with_bits(MISTRAL, 4)
assert _m["weights"] == MISTRAL["weights"], "The number of weights stays the same. Each of them gets smaller."
assert _m["bytes_per_weight"] != 4, "That is 4 bytes for each weight. A byte has 8 bits."
assert _m["bytes_per_weight"] == 0.5, f"4 bits are half a byte. Yours: {_m['bytes_per_weight']}."
assert MISTRAL["bytes_per_weight"] == 2, "You changed MISTRAL itself. Return a new dictionary."
</script>
<div data-hint>The printed dictionary has an entry for the size of one weight, in bytes.</div>
<div data-hint><code>"bytes_per_weight": bits / 8</code></div>
</py-cell>

Writing one token falls from 4.32 to 1.22 ms, 3.6 times faster at best. Reading 1,000 tokens stays at 14.63 ms. That is the pattern of the measurement in Predict, where a real program got 2.5.

## Break it

<break-it id="b1">

**Experiment 1: the same model, written differently.** Take one hidden neuron in each block. Multiply everything that goes *into* it by 16, and divide everything that comes *out* by 16. ReLU, the function in between, passes a positive factor on unchanged. So the answers are the same.

<predict-q id="b1-p" kind="choice">

What happens when you round this twin to 4 bits?

- The same as for the original. It is the same function
- <span data-correct>With a scale per table it is ruined, with a scale per row it is fine</span>
- It is ruined with both kinds of scale

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one loud neuron" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt,micro_gpt_weights,round_weights">
<script type="text/x-python" data-part="starter">
model, names = trained_gpt(), HELD[:30]
twin = stretch(model, by=16)

for title, m in (("original", model), ("twin", twin)):
    print(f"{title:9} as it is {names_loss(m, names):.3f},",
          f"4 bits per table {names_loss(round_model(m, 4), names):.3f},",
          f"4 bits per row {names_loss(round_model(m, 4, 12), names):.3f}")

loud = twin["blocks"][0]["keys"]
codes, _ = quantize([w for row in loud for w in row], 4)
print(f"weights that became 0 in this table: {codes.count(0)} of {len(codes)}")
</script>
</py-cell>

<div slot="why">

**From 1.66 to about 2.8, although the model did not change.** One loud row makes the ruler much coarser for the 47 quiet ones. In the first block 554 of 576 weights become 0. With a scale per row, the loud row has its own ruler and hurts nobody.

So the size of the error depends on how the weights are *arranged*, not only on what the model does. Large models have such loud places on their own. The LLM.int8() paper is about them: "highly systematic emergent features" that "dominate attention". Its cure is to keep these few in 16 bits and the rest in 8.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: `int()` instead of `round()`.** Somebody writes the conversion with `int(w / scale)`. It cuts off the digits after the point. All tests with 8 bits pass.

<predict-q id="b2-p" kind="choice">

What happens at 4 bits?

- Nothing. Cutting is as good as rounding when there are thousands of weights
- <span data-correct>The loss grows clearly more than with rounding</span>
- The codes no longer fit into 4 bits

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · cut or round" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt,micro_gpt_weights,round_weights">
<script type="text/x-python" data-part="starter">
model, names = trained_gpt(), HELD[:30]

def convert(model, bits, to_integer):
    small = round_model(model, 8)                         # only to get a copy: all rows are replaced below
    for new, old in zip(tables(small), tables(model)):
        for i, row in enumerate(old):
            scale = max(map(abs, row)) / (2 ** (bits - 1) - 1)
            new[i] = [to_integer(w / scale) * scale for w in row]
    return small

size = lambda m: sum(abs(w) for table in tables(m) for row in table for w in row)
print(f"as trained: loss {names_loss(model, names):.3f}")
for bits in (8, 4):
    for to_integer in (round, int):
        small = convert(model, bits, to_integer)
        print(f"{bits} bits, {to_integer.__name__:5}: loss {names_loss(small, names):.3f}, all weights together have {size(small) / size(model):.0%} of their size")
</script>
</py-cell>

<div slot="why">

Rounding makes some weights larger and some smaller, so many errors cancel in a sum. `int()` moves *every* weight towards zero. The whole model becomes quieter, and the worst error is a full mark instead of half.

At 8 bits the marks are so close that you do not see it. That is what makes this bug survive: the test that you would write first passes. Compare the converted weights with the originals, not only the final answers.

</div>
</break-it>

## In real models

**Measured speed.** llama.cpp prints this for Llama 3.1 8B. The page does not name the machine.

<right-now checked="2026-12-26">

| File type | Bits per weight | Size | Reading, tokens a second | Writing, tokens a second |
|---|---|---|---|---|
| F16 | 16.00 | 14.96 GiB | 923 | 29 |
| Q8_0 | 8.50 | 7.95 GiB | 865 | 51 |
| Q4_K_M | 4.89 | 4.58 GiB | 822 | 72 |
| Q2_K | 3.16 | 2.95 GiB | 784 | 80 |

</right-now>

Writing speeds up with every step, and reading does not. Below 4 bits there is little left to win: a third fewer bits than Q4_K_M, and 11% more speed.

**Measured quality.** When the `K` types were added in 2023, their author published the [[perplexity]] of the first LLaMA models. That is how unsure a model is per token: lower is better.

| LLaMA 7B | 16 bits | Q6_K | Q4_K_M | Q3_K_M | Q2_K |
|---|---|---|---|---|---|
| Size, as printed there | 13.0G | 5.15G | 3.80G | 3.06G | 2.67G |
| Perplexity | 5.907 | 5.911 | 5.960 | 6.150 | 6.776 |

The same curve as yours: flat, then a bend, then the cliff. And one more number from that page: the 13B model at Q2_K takes 5.13G and scores 5.855. That is better than the 7B model at *any* precision. **For the same memory, a larger model with fewer bits can beat a smaller one with many.** These are old models and one kind of test. Measure your own case.

**What the letters say.** In GGUF names the digit is the number of bits of most weights. `K` types put blocks into larger blocks, so that the scales are quantized too. `S`, `M` and `L` say how many tables get more bits than the rest. You find out in Go deeper which tables deserve it.

**What to do with this as an engineer**

1. Ask two questions about "it runs in 4-bit": how many bits on average, and measured on what?
2. Run your own [evals](#/l/8-building/first-eval) on the quantized model. Perplexity on a public text says little about your JSON, your language or your tools.
3. Start with about 4 to 5 bits if memory is tight, and with 8 if it is not. Go lower only with a measurement in hand.
4. Expect faster writing. Do not expect a faster first token for long prompts.
5. Quantize from the original file. llama.cpp warns that doing it twice "can severely reduce quality".

<figure class="hand-note">
<svg viewBox="0 0 440 170" role="img" aria-label="Fewer bits help memory and writing speed. They do not help reading a long prompt. Quality must be measured.">
  <text x="14" y="34" font-size="20">fewer bits</text>
  <text x="34" y="66" font-size="18">memory: yes</text>
  <text x="34" y="94" font-size="18">writing speed: yes</text>
  <text x="34" y="122" font-size="18">reading a long prompt: no</text>
  <text x="34" y="150" font-size="18">quality: measure it on your task</text>
  <path class="ink hl" d="M108 158 Q200 164 296 156"/>
</svg>
</figure>

## Go deeper

### When zero is not in the middle

Our codes run from −7 to 7, with 0 in the middle. That fits weights, which lie on both sides of zero. But the numbers *between* the layers can also be quantized, and after a ReLU they are never negative. Then half of the codes are never used.

The scheme of Jacob and colleagues, written for phones, has a second number. In their notation, with r for the real number and q for the code:

r = S × (q − Z)

S is the scale. Z is the **[[zero point|zero-point]]**: the code that means exactly 0. They insist that zero is stored without any error, because programs often fill arrays with zeros at the edges.

Build it. The codes now run from 0 to 2^bits − 1.

<py-cell id="d1-zero" title="Exercise · a ruler that starts somewhere else" uses="round_weights">
<script type="text/x-python" data-part="starter">
def to_codes(values, bits):
    """(codes from 0 to 2^bits - 1, scale, zero point)"""
    low, high = min(0, min(values)), max(0, max(values))      # zero is always on the ruler
    scale = (high - low) / ____                               # how many steps does the ruler have?
    zero = round(-low / scale)
    return [round(v / scale) + zero for v in values], scale, zero

def to_values(codes, scale, zero):
    return [____ for code in codes]

after_relu = [0.0, 0.3, 1.2, 2.55, 0.9, 0.0, 1.75, 0.45]
codes, scale, zero = to_codes(after_relu, 4)
worst = lambda back: max(abs(a - b) for a, b in zip(after_relu, back))
print("codes", codes, "zero point", zero)
print(f"with a zero point:    scale {scale:.3f}, worst error {worst(to_values(codes, scale, zero)):.3f}")
old_codes, old_scales = quantize(after_relu, 4)
print(f"zero in the middle:   scale {old_scales[0]:.3f}, worst error {worst(restore(old_codes, old_scales)):.3f}")
</script>
<script type="text/x-python" data-part="solution">
def to_codes(values, bits):
    """(codes from 0 to 2^bits - 1, scale, zero point)"""
    low, high = min(0, min(values)), max(0, max(values))      # zero is always on the ruler
    scale = (high - low) / (2 ** bits - 1)                               # how many steps does the ruler have?
    zero = round(-low / scale)
    return [round(v / scale) + zero for v in values], scale, zero

def to_values(codes, scale, zero):
    return [(code - zero) * scale for code in codes]

after_relu = [0.0, 0.3, 1.2, 2.55, 0.9, 0.0, 1.75, 0.45]
codes, scale, zero = to_codes(after_relu, 4)
worst = lambda back: max(abs(a - b) for a, b in zip(after_relu, back))
print("codes", codes, "zero point", zero)
print(f"with a zero point:    scale {scale:.3f}, worst error {worst(to_values(codes, scale, zero)):.3f}")
old_codes, old_scales = quantize(after_relu, 4)
print(f"zero in the middle:   scale {old_scales[0]:.3f}, worst error {worst(restore(old_codes, old_scales)):.3f}")
</script>
<script type="text/x-python" data-part="check">
_c, _s, _z = to_codes([-0.5, 0.0, 1.0], 2)
assert max(_c) < 4, f"The code {max(_c)} needs 3 bits. With 2 bits there are 4 marks, and 3 steps between them."
assert _c == [0, 1, 3] and _z == 1, f"From -0.5 to 1 with 2 bits: the codes are [0, 1, 3] and zero has the code 1. Yours: {_c}, {_z}."
_b = to_values(_c, _s, _z)
assert _b[1] == 0, f"Zero comes back as {_b[1]}. Take the zero point away before you multiply."
assert all(abs(a - b) < 1e-9 for a, b in zip(_b, [-0.5, 0, 1])), f"[-0.5, 0, 1] should come back unchanged here. Yours: {_b}."
</script>
<div data-hint>Four marks have three steps between them. And the way back undoes the last thing first.</div>
<div data-hint><code>(2 ** bits - 1)</code> and <code>(code - zero) * scale</code></div>
</py-cell>

The marks are twice as close, 0.170 apart instead of 0.364. The price is one more number per group, and one more subtraction for each product. In the GGUF table you find both kinds: `w = q * block_scale`, and `w = q * block_scale + block_min`.

### Which weights deserve more bits?

Round only *one* table to 2 bits, leave all others alone, and measure the damage. Then do it with the next table.

<py-cell id="d2-which" title="Exercise · one table at a time" uses="attention,residual_stack,feed_forward,names_lab,micro_gpt,micro_gpt_weights,round_weights">
<script type="text/x-python" data-part="starter">
model, names = trained_gpt(), HELD[:10]

def damage(model, loss, bits=2):
    """number of the table -> how much the loss grows when only this table is rounded"""
    before = loss(model)
    return {n: ____ for n in range(len(tables(model)))}     # round_model(model, bits, 12, only=[...])

hurt = damage(model, lambda m: names_loss(m, names))
for n in sorted(hurt, key=hurt.get, reverse=True)[:6]:
    table = tables(model)[n]
    print(f"{TABLE_NAMES[n]:15} {len(table) * len(table[0]):4} weights, loss {hurt[n]:+.3f}")
</script>
<script type="text/x-python" data-part="solution">
model, names = trained_gpt(), HELD[:10]

def damage(model, loss, bits=2):
    """number of the table -> how much the loss grows when only this table is rounded"""
    before = loss(model)
    return {n: loss(round_model(model, bits, 12, only=[n])) - before for n in range(len(tables(model)))}     # round_model(model, bits, 12, only=[...])

hurt = damage(model, lambda m: names_loss(m, names))
for n in sorted(hurt, key=hurt.get, reverse=True)[:6]:
    table = tables(model)[n]
    print(f"{TABLE_NAMES[n]:15} {len(table) * len(table[0]):4} weights, loss {hurt[n]:+.3f}")
</script>
<script type="text/x-python" data-part="check">
_small = {"E": [[1.0, 0.4]], "P": [[1.0, 0.9]], "blocks": [], "U": [[2.0, 1.2]]}
_loss = lambda m: 5 + sum(abs(a - b) for s, t in zip(tables(m), tables(_small)) for r, q in zip(s, t) for a, b in zip(r, q))
_d = damage(_small, _loss)
assert set(_d) == {0, 1, 2}, f"The test model has three tables. You returned the keys {sorted(_d)}."
assert abs(_d[0]) < 4, "That is the loss after rounding. We want how much it GREW: take away `before`."
assert len({round(v, 6) for v in _d.values()}) == 3, f"All tables show the same damage: {_d}. Round only table n."
assert abs(_d[0] - 0.4) < 1e-9 and abs(_d[2] - 0.8) < 1e-9, f"Expected 0.4 for the first table and 0.8 for the last. Yours: {_d}."
</script>
<div data-hint><code>only=[n]</code> rounds table n and leaves the rest alone.</div>
<div data-hint><code>loss(round_model(model, bits, 12, only=[n])) - before</code></div>
</py-cell>

Two tables stand out: the one that turns letters into numbers, and the one that turns numbers into scores for letters. Together they hold 480 of the 4,080 weights. (Ten names are few. With 60 names the same two lead.)

So spend the bits there. On all 200 names, with a scale per row:

| Plan | Bits per weight, with scales | Loss |
|---|---|---|
| everything at 3 bits | 4.33 | 1.710 |
| the two tables at 6 bits, the rest at 3 | 4.69 | 1.667 |
| everything at 4 bits | 5.33 | 1.649 |

For a third of a bit on average, the mix wins back more than half of what 3 bits lost. That is what the `M` in `Q4_K_M` means. In the 2023 version it used 6 bits for half of two kinds of tables, and *all* mixes kept the output table at 6 bits: the same table that was most sensitive in ours.

(Our groups have 12 weights, so the scales cost 1.33 bits each. With 32 or more it is much less.)

### Better than rounding each weight alone

You rounded each weight to its nearest mark. That is the best choice for one weight, but not for the sum in which it takes part. If five weights were all rounded up, it can be better to round the sixth down.

- **GPTQ** (2022) goes through a layer weight by weight and lets the ones that are still free make up for the error so far. Its authors report 3 or 4 bits "with negligible accuracy degradation" for models of up to 175 billion weights.
- An **importance matrix** in llama.cpp notes, on sample text, which weights matter for the answers. The rounding then takes more care of those.
- **Quantization-aware training** rounds during training, so that the model learns to live with it. Jacob and colleagues designed their training together with their integer scheme for this reason.

All three need data. So ask which data. A method tuned on English text may be worse for your language.

### Where the time really goes

The weights are small in memory. But in many programs the arithmetic is still done with wider numbers: codes are unpacked just before they are used. So "4-bit model" often describes storage and transport, not the calculation. That fits the table above, where reading got no faster, and even a little slower.

Integer arithmetic is possible too. The scales can be taken out of a sum: Σ (s₁ · q₁ · s₂ · q₂) = s₁ · s₂ · Σ (q₁ · q₂). The long part needs only integers. That was the point of the 2017 paper: common chips for phones calculate with integers more efficiently.

### Trade-offs

| Choice | You win | You pay |
|---|---|---|
| Fewer bits | Memory, writing speed, room for more [users](#/l/7-inference/continuous-batching) | Quality, slowly at first, then suddenly |
| Smaller groups | Outliers hurt fewer neighbours | More bits for scales |
| A zero point | Better use of the codes for one-sided numbers | One more number, one more step |
| More bits for some tables | Quality where it counts | Measuring which ones |
| Calibration data | Lower error at the same size | The result depends on that data |

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Fine at 8 bits, bad at 4 | `int()` instead of `round()`, or one scale for too many weights | Worst error: at most half a scale |
| Garbage after loading | Halves of the bytes swapped, or another group size | Pack and unpack a list with different numbers |
| One layer is ruined, the others are fine | An outlier in that table | Largest weight divided by a typical one |
| The file is small, the memory is not | Weights are unpacked to 16 or 32 bits at loading | Measure memory while the model runs |
| Division by zero | A group of only zeros | Give it any scale, for example 1 |
| Good perplexity, bad product | The test is not your task | Your own evals, on the quantized model |
| Quality drops after a second conversion | Quantized from an already quantized file | Start again from the original |

### Harder exercises

1. In Step 3, add 6 and 5 bits. On all 200 names a scale per table gives 1.645 and 1.650. Why is it no surprise that 6 bits cost so little here? (The stored weights had only 62 levels.)
2. How many bits per weight does an 8-bit block of 32 weights with a 16-bit scale need? Compare with the Q8_0 row above. (8 + 16/32 = 8.5.)
3. A GPU has 24 GB. Which of these fit, weights only: 14 billion weights at 16 bits, 32 billion at 4.9 bits, 70 billion at 3.2 bits? (28.0 GB no, 19.6 GB yes, 28.0 GB no.)
4. In Experiment 1, use `by=2`, then `by=64`. At which factor does the twin begin to suffer?

### Interview questions

**What is quantization?** Each weight is replaced by a small integer, and a group of weights shares a scale. The weight is about code × scale. It saves memory and transport, and adds an error of at most half a scale.

**Why does it speed up decode but not prefill?** Decode waits for the weights to come from memory, so fewer bytes help. A long prefill waits for the arithmetic, which stays the same.

**Why groups instead of one scale for the whole table?** The largest number sets the scale. One outlier makes the ruler coarse for everybody who shares it.

**A vendor says: "4-bit, no quality loss". What do you ask?** Which bits per weight on average, compared with which original, measured on what. And then you run your own evals.

**You have 5 GB. A 7B model at 6 bits or a 13B model at 2 to 3 bits?** It cannot be known without a test. In the 2023 LLaMA table the larger one had the better perplexity at that size. Try both on your task, and compare the speed as well: the larger one does more arithmetic.

**What is a zero point?** The code that stands for exactly 0, when the ruler does not have zero in the middle. It helps when numbers are one-sided, as after ReLU.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

The largest weight of a group has the size 2.1. You use 4-bit codes from −7 to 7. What is the scale, and what does 0.5 become?

<div slot="answer">

The scale is 2.1 / 7 = 0.3. 0.5 / 0.3 is 1.67, so the code is 2, and it comes back as 0.6.

</div>
</recall-q>
<recall-q id="r2">

Why does one very large weight ruin its neighbours?

<div slot="answer">

It sets the scale for everybody in its group. The marks move far apart, and small weights are rounded to 0. A scale per small group limits the damage.

</div>
</recall-q>
<recall-q id="r3">

A model goes from 16 to about 5 bits. Which phase gets faster, and why not the other?

<div slot="answer">

Decode (writing), because it waits for the weights to come from memory. Reading a long prompt is limited by the arithmetic, and that stays the same.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="llamacpp-quantize,llamacpp-k-quants,hf-gguf-quantization-types,jacob-quantization-paper,llm-int8-paper,gptq-paper"></res-list>
