---
id: 4-architectures/why-attention-is-expensive
title: Why full attention is expensive
build: A meter that counts every multiplication and every table cell of an attention head. You use it to find what doubles, what quadruples, and which of the two bills you can avoid.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["dot-product", "softmax"]
widget: why-attention-is-expensive
sources:
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017-06-12
  - Dao et al., FlashAttention | https://arxiv.org/abs/2205.14135 | 2022
  - Mistral-7B-v0.1, config.json | https://huggingface.co/mistralai/Mistral-7B-v0.1/blob/main/config.json | opened 2026-12-26
  - GPT-2, config.json | https://huggingface.co/openai-community/gpt2/blob/main/config.json | opened 2026-12-26
---

In attention, every token looks at every earlier token. That is its strength: any word can reach any other in one step. It is also its price. You have read the sentence "attention is quadratic". In this lesson you count until you know what it means: for the time, for the memory, and for the test you would run.

The other lessons of this module are about ways to pay less. This one is the bill.

### What runs on this page

- **The four words and the hand-made head** of [the attention lessons](#/l/3-transformer/self-attention), and random numbers as longer "texts". The bill depends on sizes, not on meaning.
- **The small GPT of [the KV cache](#/l/7-inference/kv-cache)**, with random weights, in one experiment.
- **Sizes of real models**, calculated from published settings. Those models do not run here.
- All printed numbers come from a terminal run of the code on this page. Times depend on the machine. Counts do not.

## Predict

A program keeps the table of attention scores in memory: one cell for each pair of tokens. A text of 1,000 tokens needs 64 MB for it.

<predict-q id="p-table" kind="number" answer="6400" tolerance="100">

How many MB does a text of 10,000 tokens need?

<div slot="reveal">

**6,400 MB**, so 6.4 GB. Ten times the tokens means ten times the rows *and* ten times the columns. That is 100 times the cells.

This is what **quadratic** means: the cost grows with the square of the size. Doubling gives 4 times, ten times gives 100 times.

</div>
</predict-q>

## Play

The box calculates one layer of a model as wide as Mistral 7B: 4,096 numbers per token, 32 heads, and the classic feed-forward block.

1. Double the text a few times, from the left to the right. When does the part for *pairs* overtake the part for *tokens*?
2. Look at the line "twice this text". Is it ever 2? Is it ever 4?
3. Switch the table from **kept whole** to **one row at a time**. Which of the numbers change?

<attention-bill id="abill"></attention-bill>

The player draws the table for the length you chose, and then for twice that length.

<flow-player flow="double-the-text" input-from="#abill" title="Twice the text"></flow-player>

## The idea

### Two kinds of work

A layer does two kinds of work.

**Work per token.** Each token goes through the weight matrices, alone. Twice the tokens, twice the work. This is **linear** growth.

**Work per pair.** Each token's query meets the key of each token. This gives a table of scores: n rows, n columns. Then the values are mixed with the shares, again one step per cell. Twice the tokens, four times the cells.

<figure class="hand-note">
<svg viewBox="0 0 440 250" role="img" aria-label="Three tokens: 3 steps per token and a table of 9 cells. Six tokens: 6 steps and a table of 36 cells, four times as many.">
  <text x="14" y="30" font-size="20">3 tokens</text>
  <path class="ink" d="M20 46 h54 v54 h-54 z M38 46 v54 M56 46 v54 M20 64 h54 M20 82 h54"/>
  <text x="14" y="190" font-size="18">9 cells</text>
  <text x="164" y="30" font-size="20">6 tokens</text>
  <path class="ink" d="M170 46 h108 v108 h-108 z M188 46 v108 M206 46 v108 M242 46 v108 M260 46 v108 M170 64 h108 M170 82 h108 M170 118 h108 M170 136 h108"/>
  <path class="ink hl" d="M224 42 V158 M166 100 H282"/>
  <text x="164" y="190" font-size="18">36 cells</text>
  <text x="304" y="90" font-size="18">four small</text>
  <text x="304" y="114" font-size="18">tables</text>
  <text x="14" y="232" font-size="17" class="soft">per token: ×2.   per pair: ×4.</text>
</svg>
</figure>

As an engineer you know this picture: a loop inside a loop over the same list. The comparison stops at one point. You cannot repair it with an index, as you would in a database. The shares come from softmax, and softmax needs *all* scores of a row to know its total.

<predict-q id="i-cells" kind="number" answer="16">

A text becomes 4 times as long. The table gets how many times as many cells?

<div slot="reveal">

**16.** 4 times the rows, 4 times the columns.

</div>
</predict-q>

### Two bills

The work per pair costs **time**. Keeping the table costs **memory**. People often say "quadratic" and mean both. But they are two bills, and Step 4 shows that you can refuse one of them.

## Code along

`meter.dot(a, b)` is a dot product that also counts its multiplications. `meter.hold(cells)` says that table cells now occupy memory, `meter.drop(cells)` frees them, and `meter.peak` is the highest level.

### Step 1: a formula and a meter

One head turns words with `width` numbers into queries, keys and values with `size` numbers. Write the three counts as formulas. The meter then runs the real head and tells you whether they are right.

<py-cell id="s1-count" title="Step 1 · count one head" uses="attention,attention_bill">
<script type="text/x-python" data-part="starter">
def head_work(n, width, size):
    projections = 3 * n * width * size       # n words through W_Q, W_K and W_V
    scores = ____                            # every query meets every key: size multiplications each
    mixing = ____                            # n x n shares, each times a value with size numbers
    return projections, scores, mixing

meter = Meter()
Q, K, V = project(X, WQ, WK, WV, meter)      # our 4 words: width 3, size 2
print("counted:   projections", meter.multiplications)
whole_table(Q, K, V, meter)
print("counted:   everything ", meter.multiplications)
print("formula:  ", head_work(4, 3, 2), "together", sum(head_work(4, 3, 2)))
for n in (8, 16):
    print(f"{n} words: ", head_work(n, 3, 2))
</script>
<script type="text/x-python" data-part="solution">
def head_work(n, width, size):
    projections = 3 * n * width * size       # n words through W_Q, W_K and W_V
    scores = n * n * size                    # every query meets every key: size multiplications each
    mixing = n * n * size                    # n x n shares, each times a value with size numbers
    return projections, scores, mixing

meter = Meter()
Q, K, V = project(X, WQ, WK, WV, meter)      # our 4 words: width 3, size 2
print("counted:   projections", meter.multiplications)
whole_table(Q, K, V, meter)
print("counted:   everything ", meter.multiplications)
print("formula:  ", head_work(4, 3, 2), "together", sum(head_work(4, 3, 2)))
for n in (8, 16):
    print(f"{n} words: ", head_work(n, 3, 2))
</script>
<script type="text/x-python" data-part="check">
_got = head_work(4, 3, 2)
assert _got[1] != 8, "4 × 2 = 8 is one row of the table. Every one of the 4 queries meets all 4 keys."
assert _got[1] != 16, "16 is the number of cells. Each cell is a dot product, and that takes `size` multiplications."
assert _got[1] == 32, f"4 queries × 4 keys × 2 numbers = 32. Yours: {_got[1]}."
assert _got[2] == 32, f"Mixing: each of the 4 × 4 shares is multiplied with the 2 numbers of a value, so 32. Yours: {_got[2]}."
for _n in (5, 9):
    _m = Meter()
    whole_table(*project(random_text(_n, 6), *[random_text(3, 6, s) for s in (2, 3, 4)], _m), _m)
    assert sum(head_work(_n, 6, 3)) == _m.multiplications, f"For {_n} words with width 6 and size 3 the meter says {_m.multiplications}, your formula {sum(head_work(_n, 6, 3))}. Use n and size, not fixed numbers."
</script>
<div data-hint>How many cells does the table have for n words? How many multiplications does one cell need?</div>
<div data-hint>Both are <code>n * n * size</code>.</div>
</py-cell>

The formula and the meter agree: 72 + 32 + 32 = 136. For our four words the projections cost more than the table. At 16 words they cost 288, and the table 512 + 512. The square starts small and wins later.

### Step 2: when does it win?

Now a whole layer. Per token there are four matrices of `width × width` (W_Q, W_K, W_V, W_O) and [the feed-forward block](#/l/3-transformer/the-mlp-block) with two larger ones, together 8 × width². So 12 × width² for each token.

For the pairs, all heads together do 2 × n × n × width. The number of heads disappears: twice the heads are half the size.

<py-cell id="s2-layer" title="Step 2 · tokens against pairs" uses="attention,attention_bill">
<script type="text/x-python" data-part="starter">
def layer_work(n, width):
    tokens = 12 * n * width ** 2             # every token through all weights of the layer
    pairs = ____                             # scores and mixing, all heads together
    return tokens, pairs

for n in (1024, 8192, 32768, 131072):
    tokens, pairs = layer_work(n, 4096)
    growth = ____                            # work for twice the text, divided by the work for this text
    print(f"{n:7,} tokens: pairs cost {pairs / tokens:4.0%} of the tokens' part, twice the text costs {growth:.2f} times")
</script>
<script type="text/x-python" data-part="solution">
def layer_work(n, width):
    tokens = 12 * n * width ** 2             # every token through all weights of the layer
    pairs = 2 * n * n * width                # scores and mixing, all heads together
    return tokens, pairs

for n in (1024, 8192, 32768, 131072):
    tokens, pairs = layer_work(n, 4096)
    growth = sum(layer_work(2 * n, 4096)) / (tokens + pairs)   # work for twice the text, divided by this one
    print(f"{n:7,} tokens: pairs cost {pairs / tokens:4.0%} of the tokens' part, twice the text costs {growth:.2f} times")
</script>
<script type="text/x-python" data-part="check">
_t, _p = layer_work(10, 5)
assert _p != 500, "That is the scores only. Mixing the values costs the same again."
assert _p == 1000, f"10 tokens, width 5: 2 × 10 × 10 × 5 = 1,000. Yours: {_p}."
assert layer_work(20, 5)[1] == 4 * _p, "Twice the tokens must give 4 times the pair work. Is n in there twice?"
assert abs(growth - 3.68) < 0.01, f"For 131,072 tokens the last growth should be 3.68. Yours is {growth:.2f}. Divide the whole layer (both parts) at 2 * n by the whole layer at n."
</script>
<div data-hint>Scores: n × n × width. Mixing: the same again.</div>
<div data-hint><code>2 * n * n * width</code> and <code>sum(layer_work(2 * n, 4096)) / (tokens + pairs)</code></div>
</py-cell>

At 1,024 tokens the pairs add 4%, and doubling the text costs 2.08 times as much. At 131,072 tokens they cost 5 times as much as all weights together, and doubling costs 3.68 times.

Both parts are equal when 2 × n² × width = 12 × n × width². So n = 6 × width: here 24,576 tokens. A wider model hits the wall later. (We count the whole table, as our simple head computes it. A program that skips the hidden half reaches this point at about twice the length.)

### Step 3: the table in memory

Real models use 16 bits, so 2 bytes, for each number. Each head has its own table.

<py-cell id="s3-memory" title="Step 3 · how much memory, how long a text?">
<script type="text/x-python" data-part="starter">
import math

def table_bytes(n, heads, bytes_per_number=2):
    return ____

def longest_text(budget, heads, bytes_per_number=2):
    """The longest text whose table fits into `budget` bytes."""
    return math.isqrt(____)                  # isqrt: the square root, rounded down

for n in (1024, 8192, 32768, 131072):
    print(f"{n:7,} tokens: {table_bytes(n, 32) / 1e9:8,.2f} GB in one layer")
for gb in (16, 32, 64):
    print(f"{gb} GB hold the table of {longest_text(gb * 10**9, 32):,} tokens")
</script>
<script type="text/x-python" data-part="solution">
import math

def table_bytes(n, heads, bytes_per_number=2):
    return n * n * heads * bytes_per_number

def longest_text(budget, heads, bytes_per_number=2):
    """The longest text whose table fits into `budget` bytes."""
    return math.isqrt(budget // (heads * bytes_per_number))                  # isqrt: the square root, rounded down

for n in (1024, 8192, 32768, 131072):
    print(f"{n:7,} tokens: {table_bytes(n, 32) / 1e9:8,.2f} GB in one layer")
for gb in (16, 32, 64):
    print(f"{gb} GB hold the table of {longest_text(gb * 10**9, 32):,} tokens")
</script>
<script type="text/x-python" data-part="check">
assert table_bytes(10, 3) != 300, "Those are the cells of 3 tables. Each cell takes 2 bytes."
assert table_bytes(10, 3) == 600, f"10 × 10 cells × 3 heads × 2 bytes = 600. Yours: {table_bytes(10, 3)}."
assert longest_text(600, 3) == 10, f"600 bytes hold exactly the table of 10 tokens with 3 heads. Yours: {longest_text(600, 3)}. First divide the budget by the bytes that one cell needs in all heads, then take the root."
assert longest_text(599, 3) == 9, "With one byte less, 10 tokens do not fit."
assert table_bytes(10, 3, 4) == 1200 and longest_text(1200, 3, 4) == 10, "Use bytes_per_number, not a fixed 2."
</script>
<div data-hint>Cells per head: n × n. Then all heads, then bytes.</div>
<div data-hint>Turn it around: n × n = budget / (heads × bytes). <code>budget // (heads * bytes_per_number)</code></div>
</py-cell>

At 32,768 tokens the tables of one layer need 68.72 GB. The weights of the whole Mistral 7B are 14.48 GB.

Now read the last lines. 16 GB hold 15,811 tokens, 32 GB hold 22,360, 64 GB hold 31,622. **Twice the memory buys 1.41 times the text.** This is the quadratic wall: money does not move it far.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="Twice the money buys 1.41 times the text. Four times the money buys twice the text.">
  <text x="14" y="36" font-size="21">2 × the memory</text>
  <path class="ink" d="M170 29 L204 29 M195 23 L206 29 L195 35"/>
  <text x="218" y="36" font-size="21">1.41 × the text</text>
  <path class="ink hl" d="M216 45 Q290 52 366 43"/>
  <text x="14" y="84" font-size="21">4 × the memory</text>
  <path class="ink" d="M170 77 L204 77 M195 71 L206 77 L195 83"/>
  <text x="218" y="84" font-size="21">2 × the text</text>
  <text x="14" y="130" font-size="17" class="soft">you pay the square, you get the root</text>
</svg>
</figure>

### Step 4: do you need the table?

A row of the table is needed for one word: scores, shares, mix. After that nobody reads it again. So make one row, use it, throw it away.

<py-cell id="s4-rows" title="Step 4 · the same head, one row at a time" uses="attention,attention_bill">
<script type="text/x-python" data-part="starter">
import math

def row_by_row(Q, K, V, meter):
    out = []
    for t, q in enumerate(Q):
        row = [meter.dot(q, k) / math.sqrt(len(q)) for k in ____]      # only words that t may see
        meter.hold(len(row))
        shares = softmax(row)
        out.append([meter.dot(shares, column) for column in zip(*____)])   # their values
        meter.drop(len(row))
    return out

Q, K, V = [random_text(64, 4, seed) for seed in (1, 2, 3)]             # 64 words, 4 numbers each
for way in (whole_table, row_by_row):
    meter = Meter()
    way(Q, K, V, meter)
    print(f"{way.__name__:12} {meter.multiplications:6,} multiplications, {meter.peak:5,} cells held at once")
</script>
<script type="text/x-python" data-part="solution">
import math

def row_by_row(Q, K, V, meter):
    out = []
    for t, q in enumerate(Q):
        row = [meter.dot(q, k) / math.sqrt(len(q)) for k in K[:t + 1]]      # only words that t may see
        meter.hold(len(row))
        shares = softmax(row)
        out.append([meter.dot(shares, column) for column in zip(*V[:t + 1])])   # their values
        meter.drop(len(row))
    return out

Q, K, V = [random_text(64, 4, seed) for seed in (1, 2, 3)]             # 64 words, 4 numbers each
for way in (whole_table, row_by_row):
    meter = Meter()
    way(Q, K, V, meter)
    print(f"{way.__name__:12} {meter.multiplications:6,} multiplications, {meter.peak:5,} cells held at once")
</script>
<script type="text/x-python" data-part="check">
_T = project(X, WQ, WK, WV, Meter())
_want = rounded(head(X, WQ, WK, WV, scale=True)[1], 6)
_m = Meter()
_got = rounded(row_by_row(*_T, _m), 6)
assert _got[3] == _want[3] or len(_got) != 4, f"slept should collect {_want[3]}. Yours: {_got[3]}. It may see all words up to itself, so K[:t + 1]."
assert _got == _want, f"The first word should collect {_want[0]} and yours collects {_got[0]}. Word t may see the words 0 to t. With all of K it also sees the future."
assert _m.peak == 4, f"For 4 words the longest row has 4 cells. Your peak is {_m.peak}."
</script>
<div data-hint>There is no mask here. A later word is hidden if you never compute its score. Which part of <code>K</code> may word <code>t</code> see?</div>
<div data-hint><code>K[:t + 1]</code> and <code>V[:t + 1]</code></div>
</py-cell>

The results are the same. The memory fell from 4,096 cells to 64: from n² to n. The multiplications fell too, from 32,768 to 16,640, because we no longer compute what the mask hides. But with 128 words this version needs 66,048. That is 3.97 times as many. **Half of a square is still a square.**

So the memory bill can be avoided, with no loss at all. The time bill cannot, as long as every word looks at every earlier one.

## Break it

<break-it id="b1">

**Experiment 1: a test that is too short.** You want to know whether your service can offer 128,000 tokens. You measure 500 tokens and 1,000 tokens. The work doubles: 2.04 times. "It is linear", you write, and plan 128 times the work of 1,000 tokens.

<predict-q id="b1-p" kind="choice">

How many times the work is it really, in a layer with width 4,096?

- About 128
- About 260
- <span data-correct>About 760</span>
- About 16,000

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · from 1,000 to 128,000" uses="attention,attention_bill" needs="s2-layer">
<script type="text/x-python" data-part="starter">
def work(n):
    return sum(layer_work(n, 4096))

print(f"500 to 1,000 tokens: {work(1000) / work(500):.2f} times")
print(f"1,000 to 128,000 tokens: planned 128 times, needed {work(128_000) / work(1000):.0f} times")
for n in (1000, 128_000):
    tokens, pairs = layer_work(n, 4096)
    print(f"at {n:7,}: {pairs / (tokens + pairs):.0%} of the work is for pairs")
</script>
</py-cell>

<div slot="why">

**764 times**, six times the plan. In your test the pairs were 4% of the work, so you measured the *other* part, the one that is linear. At 128,000 tokens the pairs are 84%.

It is not 16,384 either, which is 128². That would be right only if the pairs had been everything from the start. The truth is between the two, and it moves with the length.

The lesson for a load test: measure at the length you will sell. A small part that grows faster is invisible in a small test.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: "We have a KV cache, so it is linear."** A cache keeps the keys and values of old tokens. We write 24 letters one by one with the small GPT and count the scores. Then we read the same 24 letters in a single pass.

<predict-q id="b2-p" kind="choice">

Which way computes more scores?

- Reading in one pass
- One by one, with the cache
- <span data-correct>Both the same</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · count the scores of the small GPT" uses="attention,small_gpt">
<script type="text/x-python" data-part="starter">
gpt, text = make_gpt(), encode("the tired cat slept on t")        # 24 letters
count = 0

def counting(Q, K, V, store):
    """The usual head, and it notes how many scores it needs."""
    global count
    count += sum(len(store["K"]) + i + 1 for i in range(len(Q)))
    return head_with_cache(Q, K, V, store)

def one_pass(text):
    forward(gpt, text, head=counting)

def with_cache(text):
    cache = new_cache(gpt)
    for token in text:
        forward(gpt, [token], cache, head=counting)

def without_cache(text):
    for end in range(1, len(text) + 1):
        forward(gpt, text[:end], head=counting)

for way in (one_pass, with_cache, without_cache):
    seen = []
    for n in (12, 24):
        count = 0
        way(text[:n])
        seen.append(count)
    print(f"{way.__name__:13} 12 letters: {seen[0]:5,}   24 letters: {seen[1]:6,}   ({seen[1] / seen[0]:.2f} times)")
</script>
</py-cell>

<div slot="why">

**The same: 2,400.** Letter 24 looks at 24 letters, letter 23 at 23, and so on. When and in which pass they do it does not matter: 24 × 25 / 2 = 300 pairs, in 4 heads of 2 layers.

A single *step* with a cache is linear: the new token looks once at each old one. All steps together are a square again. Without a cache it is worse: 20,800 scores, and 7.14 times as many for twice the text. That is on its way to 8, a **cube**. So the cache does not remove the square. It saves you from the cube.

</div>
</break-it>

## In real models

**The authors knew.** The paper that introduced the transformer lists self-attention with "O(n² · d)" per layer, where n is the length and d the width. It says self-attention is faster than a recurrent layer "when the sequence length n is smaller than the representation dimensionality d", which was "most often the case" in machine translation. It also names a way out for "very long sequences": let each token see only a neighbourhood.

**Step 4 is a real product.** FlashAttention (2022) computes the exact result without storing the table in the GPU's main memory. Its first sentence is this lesson: "Transformers are slow and memory-hungry on long sequences, since the time and memory complexity of self-attention are quadratic in sequence length." Its memory is "linear in sequence length". It was also *faster*, "up to 7.6x on GPT-2", because writing and reading the table took more time than computing it. <claim-tag kind="documented"></claim-tag>

Note what this does not say. FlashAttention still computes a score for every pair. The time is a smaller square.

<right-now checked="2026-12-26">

**How the longest text grew.** Read in each model's `config.json` on Hugging Face. The two Llama files come from copies that NousResearch published, because Meta's own pages ask for a login.

| Model | Longest text | Cells in one table | Times GPT-2 |
|---|---|---|---|
| GPT-2 (124M) | 1,024 | 1.0 million | 1 |
| Llama 2 7B | 4,096 | 16.8 million | 16 |
| Mistral-7B-v0.1 | 32,768 | 1,074 million | 1,024 |
| Llama 3.1 8B | 131,072 | 17,180 million | 16,384 |

Tokens grew 128 times, cells 16,384 times. Mistral's config also names a `sliding_window` of 4,096, a way to look at fewer tokens. A program that uses it builds a smaller table.

</right-now>

**What to do with this as an engineer**

1. Ask which bill you have. Out of memory with long texts: is a table stored somewhere? Too slow with long texts: only fewer pairs help.
2. Test at the real length, never at a comfortable one.
3. Shorten the text where you can. At 131,072 tokens, half the text saves 71% of the work of a layer.

## Go deeper

### Where 2 × n² × width comes from

Take h heads. Each has queries and keys with `size` numbers.

- Scores of one head: n × n cells, `size` multiplications each.
- Mixing in one head: n × n shares, each times a value with `size` numbers.
- Together 2 × n² × size. For h heads: 2 × n² × size × h.
- And size × h = width.

So the *time* for pairs does not depend on the number of heads. The *memory* of the tables does: h tables with n² cells each. With 32 heads and 8,192 tokens that is 4.29 GB per layer, while the tokens themselves take 0.067 GB.

What did we leave out? The additions (as many as multiplications, roughly), softmax, the division by the root, and all transport of data. For the *growth* they do not matter: they too are per token or per pair. For milliseconds they do. FlashAttention won its time with transport alone.

### Find the exponent

You cannot always read the code. You can always measure twice. If the cost grows like n to the power p, then doubling n multiplies it by 2 to the power p. So p is the base-2 logarithm of the ratio. Linear gives 1, quadratic 2.

<py-cell id="d1-exponent" title="Exercise · which power is it?" uses="attention,attention_bill" needs="s2-layer">
<script type="text/x-python" data-part="starter">
import math
from time import perf_counter

def exponent(cost_n, cost_2n):
    """p, if the cost grows like n ** p."""
    return ____

def work(n):
    return sum(layer_work(n, 4096))

print("a layer, from counts")
for n in (1000, 10_000, 100_000, 1_000_000):
    print(f"  {n:9,} to twice that: {exponent(work(n), work(2 * n)):.2f}")

def seconds(n):
    Q, K, V = [random_text(n, 8, seed) for seed in (1, 2, 3)]
    start = perf_counter()
    whole_table(Q, K, V, Meter())
    return perf_counter() - start

times = [seconds(n) for n in (64, 128, 256)]
print("one head without its projections, from a clock")
print("  exponents:", *(f"{exponent(a, b):.2f}" for a, b in zip(times, times[1:])))
</script>
<script type="text/x-python" data-part="solution">
import math
from time import perf_counter

def exponent(cost_n, cost_2n):
    """p, if the cost grows like n ** p."""
    return math.log2(cost_2n / cost_n)

def work(n):
    return sum(layer_work(n, 4096))

print("a layer, from counts")
for n in (1000, 10_000, 100_000, 1_000_000):
    print(f"  {n:9,} to twice that: {exponent(work(n), work(2 * n)):.2f}")

def seconds(n):
    Q, K, V = [random_text(n, 8, seed) for seed in (1, 2, 3)]
    start = perf_counter()
    whole_table(Q, K, V, Meter())
    return perf_counter() - start

times = [seconds(n) for n in (64, 128, 256)]
print("one head without its projections, from a clock")
print("  exponents:", *(f"{exponent(a, b):.2f}" for a, b in zip(times, times[1:])))
</script>
<script type="text/x-python" data-part="check">
assert exponent(3, 6) != 2, "6 / 3 = 2 is the ratio. The exponent is the power of 2 that gives this ratio: here 1."
assert abs(exponent(3, 6) - 1) < 1e-9, f"From 3 to 6 is a doubling, so linear: 1. Yours: {exponent(3, 6)}."
assert abs(exponent(5, 20) - 2) < 1e-9, f"From 5 to 20 is 4 times, so quadratic: 2. Yours: {exponent(5, 20)}."
</script>
<div data-hint>Which p solves 2 ** p = cost_2n / cost_n?</div>
<div data-hint><code>math.log2(cost_2n / cost_n)</code></div>
</py-cell>

From counts: 1.06, 1.37, 1.85, 1.98. The exponent of a whole layer is not a constant. It slides from 1 to 2 as the text grows. From the clock we got 1.98 and 2.03 for the head alone, in one terminal run. Yours will differ a little.

Use it on a real service: send 4,000 and 8,000 tokens, then 32,000 and 64,000, and compare the time to the first token. An exponent that rises tells you that the square is waking up.

### In blocks: when one row is too long

Row by row holds n cells. Can you hold fewer? Softmax seems to forbid it, because it needs the total of the row. But a total can be collected in pieces.

Read a block of keys. Keep three things: the highest score so far (`top`), the sum of the powers, and the sum of powers times values. All powers are measured against `top`, or `exp` overflows. When the next block has a higher top, the old sums were measured against the wrong one. Shrink them by `exp(old top - new top)`, then add.

<py-cell id="d2-blocks" title="Exercise · join two halves of a softmax" uses="attention,attention_bill">
<script type="text/x-python" data-part="starter">
import math

def read_block(q, keys, values):
    """(top, sum of powers, sum of powers times values) of one block. Powers are measured against top."""
    scores = [dot(q, k) / math.sqrt(len(q)) for k in keys]
    top = max(scores)
    powers = [math.exp(s - top) for s in scores]
    return top, sum(powers), [sum(p * v for p, v in zip(powers, column)) for column in zip(*values)]

def join(a, b):
    """Two notes become one, as if both blocks had been read together."""
    top = max(a[0], b[0])
    shrink_a, shrink_b = ____, ____                        # from the old top to the common one
    total = shrink_a * a[1] + shrink_b * b[1]
    mix = [shrink_a * x + shrink_b * y for x, y in zip(a[2], b[2])]
    return top, total, mix

def in_blocks(q, keys, values, block):
    note = read_block(q, keys[:block], values[:block])
    for start in range(block, len(keys), block):
        note = join(note, read_block(q, keys[start:start + block], values[start:start + block]))
    top, total, mix = note
    return [x / total for x in mix]                        # only now do we divide by the total

Q, K, V = project(X, WQ, WK, WV, Meter())
for block in (4, 2, 1):
    print(f"blocks of {block}: slept collects", rounded([in_blocks(Q[3], K, V, block)])[0])
</script>
<script type="text/x-python" data-part="solution">
import math

def read_block(q, keys, values):
    """(top, sum of powers, sum of powers times values) of one block. Powers are measured against top."""
    scores = [dot(q, k) / math.sqrt(len(q)) for k in keys]
    top = max(scores)
    powers = [math.exp(s - top) for s in scores]
    return top, sum(powers), [sum(p * v for p, v in zip(powers, column)) for column in zip(*values)]

def join(a, b):
    """Two notes become one, as if both blocks had been read together."""
    top = max(a[0], b[0])
    shrink_a, shrink_b = math.exp(a[0] - top), math.exp(b[0] - top)     # from the old top to the common one
    total = shrink_a * a[1] + shrink_b * b[1]
    mix = [shrink_a * x + shrink_b * y for x, y in zip(a[2], b[2])]
    return top, total, mix

def in_blocks(q, keys, values, block):
    note = read_block(q, keys[:block], values[:block])
    for start in range(block, len(keys), block):
        note = join(note, read_block(q, keys[start:start + block], values[start:start + block]))
    top, total, mix = note
    return [x / total for x in mix]                        # only now do we divide by the total

Q, K, V = project(X, WQ, WK, WV, Meter())
for block in (4, 2, 1):
    print(f"blocks of {block}: slept collects", rounded([in_blocks(Q[3], K, V, block)])[0])
</script>
<script type="text/x-python" data-part="check">
try:
    _big = in_blocks([1000.0], [[0.0], [1.0]], [[1.0], [2.0]], 1)
except OverflowError:
    raise AssertionError("exp became too large. The difference must be 0 or negative: old top minus common top.")
_one = in_blocks([1.0], [[0.0], [1.0]], [[0.0], [1.0]], 1)[0]
assert abs(_one - 0.5) > 1e-6, "Both blocks got equal weight. A block with a lower top must shrink by exp(its top - the common top)."
assert abs(_one - 0.731059) < 1e-5, f"Scores 0 and 1 with the values 0 and 1 give 0.7311. Yours: {_one:.4f}."
assert abs(_big[0] - 2) < 1e-9, f"With the scores 0 and 1,000 the second value should win completely: 2. Yours: {_big}."
_w = head(X, WQ, WK, WV, scale=True)[1][3]
for _b in (1, 2, 3):
    assert rounded([in_blocks(Q[3], K, V, _b)], 6) == rounded([_w], 6), f"Blocks of {_b} words give another result than the whole row."
</script>
<div data-hint>If the block's own top is the common top, the factor is 1. If it is lower, the factor is below 1.</div>
<div data-hint><code>math.exp(a[0] - top)</code> and <code>math.exp(b[0] - top)</code></div>
</py-cell>

`[2.7, 0.32]` every time, the value you know from the attention lessons. FlashAttention cuts queries, keys and values into blocks like this, so that each block fits into the small, fast memory on the GPU chip. The paper calls it *tiling*. You know the pattern from distributed counting: each worker sends a partial result, and the parts can be merged in any grouping.

### What training adds

Training runs the layer forward and then backward, to find [the slope for each weight](#/l/1-neural-networks/backprop-build-micrograd-1). The backward pass normally needs the scores and shares again, so a simple program keeps the tables of *all* layers until then. In Step 3 you counted one layer.

FlashAttention stores the output and the softmax statistics and computes the blocks a second time on the way back. The authors do more multiplications than necessary, and save time: "even with more FLOPs, our recomputation speeds up the backward pass due to reduced HBM accesses." HBM is the GPU's main memory. Computing something twice can be cheaper than fetching it once.

### What the square buys

Why does anyone accept it? The paper's own table compares three kinds of layers, for n tokens of width d:

| Layer | Work per layer | Steps that must wait for each other | Steps between the first and the last token |
|---|---|---|---|
| Self-attention | n² × d | 1 | 1 |
| Recurrent | n × d² | n | n |
| Self-attention on r neighbours | r × n × d | 1 | n / r |

(All of them up to constant factors.) A [recurrent network](#/l/2-language-models/rnns-and-lstms) is linear, but token 1,000 waits for token 999, and news from token 1 must survive 999 steps. Attention does everything at once and connects everything directly. That fits a GPU, which is fast at large, independent work. The square is the price for "every pair, in one step".

With d = 512, as in that paper, a sentence of 50 tokens is far below the point where n² × d passes n × d². With 100,000 tokens it is far above it. The design did not get worse. The texts got longer.

### Where can you cut?

Look at the bill, 2 × n² × width, and the memory that stays with a KV cache. Each idea of this module attacks one place:

- **Smaller notes, same pairs:** [grouped-query attention](#/l/4-architectures/grouped-query-attention) and [multi-head latent attention](#/l/4-architectures/multi-head-latent-attention). The square stays.
- **Fewer pairs:** [sliding windows and sparse attention](#/l/4-architectures/sliding-window-and-sparse-attention). Something is not seen directly any more.
- **No pairs:** [linear attention](#/l/4-architectures/linear-attention) and [state-space layers](#/l/4-architectures/state-space-layers). A summary of fixed size replaces the notes.
- **A mix of layers:** [hybrid stacks](#/l/4-architectures/hybrids).

When you read about a new one, ask three things. Which term of the bill gets smaller? Is the result exact or different? At which length was it measured?

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Out of memory with long texts, fine with short ones | A table of n × n is stored, for example because attention weights are returned for a plot | Calculate `table_bytes`. Does it match what is missing? |
| Memory grows with the square although you use a fast attention function | The *mask* is stored as an n × n table for each text | Look at the shape of the mask. Let the function build it |
| The load test was fine, long texts time out | The test had short texts | `exponent` at the real length |
| A cost estimate is wrong by a factor of 2 | One side counts the hidden half of the table, or counts multiplication and addition as two operations | Write down what you count |
| Row-by-row code gives NaN or overflow | Powers without subtracting the highest score | The test with the score 1,000 |
| Row by row in Python is slow | A loop over rows gives up the GPU's parallel work | Blocks of many rows, not one |

### Trade-offs

- **Block size.** One row at a time holds the least and wastes a parallel machine. The whole table is parallel and does not fit. Real programs choose the largest block that fits into fast memory.
- **Exact or approximate.** Avoiding the table changes nothing in the answer. Avoiding pairs does. Try the first before the second.
- **A long window or a short text.** A model that accepts 131,072 tokens does not make it wise to send them. Picking the right 4,000 tokens is often [the cheaper engineering](#/l/10-agents/context-engineering-what-fills-the-window).

### Harder exercises

1. Change `layer_work` so that it counts only the pairs that the mask allows: n × (n + 1) / 2 cells. Where are both parts equal now? (n + 1 = 12 × width, so 49,151 tokens for width 4,096.)
2. Give `row_by_row` a parameter `rows`: it computes that many rows at once. What is the peak for 64 words and 8 rows? (With full rows 8 × 64 = 512 cells. If each row stops at its own word, the last block holds 57 + 58 + … + 64 = 484.)
3. A model twice as wide, the same text. Which part of the layer grows 2 times, which 4 times? (Pairs 2, tokens 4. So for a wider model pairs matter less.)
4. Use `exponent` on `without_cache` from Experiment 2 for 12 and 24 letters. (2.84. The limit is 3.)

We did not run exercise 2. The numbers for it are arithmetic.

### Interview questions

**Why is self-attention quadratic?** Each of n tokens computes a score against each of n tokens, and mixes n values. The work is 2 × n² × width per layer. A causal mask halves it and keeps the square.

**Is the quadratic part always the largest?** No. The weights cost about 12 × n × width². Both are equal at n = 6 × width when the whole table is computed. Far below that, a layer is linear in practice.

**What does FlashAttention change?** The memory traffic, not the result. It computes the exact attention in blocks and never stores the n × n table in the GPU's main memory. Memory becomes linear. The number of scores stays quadratic.

**Does a KV cache make generation linear?** One step, yes. All steps for a text of n tokens add up to about n²/2 scores per head, the same as reading it in one pass. Without a cache it would be about n³/6.

**Your GPU has twice the memory now. How much longer can the texts be?** If a stored table is the limit: 1.41 times. If the KV cache is the limit: twice, because it grows in a straight line. So find out which one it is.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Which part of a layer doubles with twice the text, and which part quadruples?

<div slot="answer">

The work of the weights doubles: each token goes through them alone. The work for pairs quadruples: scores and mixing, one step for each cell of an n × n table.

</div>
</recall-q>
<recall-q id="r2">

You compute the table row by row and throw each row away. Which bill gets smaller, and which stays quadratic?

<div slot="answer">

The memory falls from n² cells to n. The work stays quadratic. Skipping the hidden half saves a factor of 2, and half of a square is still a square.

</div>
</recall-q>
<recall-q id="r3">

A test with 500 and 1,000 tokens shows a factor of about 2. Why is that no proof that the service is linear?

<div slot="answer">

At this length the pairs are only a few percent of the work, so you measure the linear part. The quadratic part grows faster and takes over later. Measure at the length you will use.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="vaswani-attention-2017,flashattention-paper"></res-list>
