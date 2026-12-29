---
id: 4-architectures/grouped-query-attention
title: Grouped-query attention
build: An attention layer in which several query heads share one set of keys and values. You convert a small GPT to it, measure the KV cache, and see what the conversion costs.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["dot-product", "softmax", "model-size-and-memory"]
widget: grouped-query-attention
sources:
  - Ainslie et al., GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints | https://arxiv.org/abs/2305.13245 | 2023-05-22
  - Shazeer, Fast Transformer Decoding: One Write-Head is All You Need | https://arxiv.org/abs/1911.02150 | 2019-11-06
  - Hugging Face Transformers, modeling_llama.py | https://github.com/huggingface/transformers/blob/main/src/transformers/models/llama/modeling_llama.py | opened 2026-12-26
  - Mistral-7B-v0.1, config.json | https://huggingface.co/mistralai/Mistral-7B-v0.1/blob/main/config.json | opened 2026-12-26
  - Qwen3-8B, config.json | https://huggingface.co/Qwen/Qwen3-8B/blob/main/config.json | opened 2026-12-26
---

[The last lesson](#/l/4-architectures/why-attention-is-expensive) had two bills: time for every pair, and memory for a table that you can avoid. A third one stays while a model writes. [The KV cache](#/l/7-inference/kv-cache) keeps a key and a value of every token, for every head, in every layer. And each new token must read all of it.

Here is the simplest way to make it smaller: do the heads really need their own keys and values each? Let several of them share. That is [[grouped-query attention|grouped-query-attention]], GQA for short, and you will find it in the settings of many open models.

### What runs on this page

- **The four words and two hand-made heads** of [the lesson on multiple heads](#/l/3-transformer/multi-head-attention).
- **The small GPT of the KV cache lesson**, with random weights. It writes nonsense. The size of its cache is real.
- **A tiny training task** with two heads. It shows what a conversion breaks. It says nothing about the quality of a language model.
- **Sizes of real models**, calculated from their published settings, and results quoted from the GQA paper. Those models do not run here.

## Predict

A model has 32 heads. We change it: every 4 query heads now share one set of keys and values.

<predict-q id="p-what" kind="choice">

What becomes 4 times smaller?

- The number of scores to compute
- <span data-correct>The memory for keys and values</span>
- The number of questions a word can ask

<div slot="reveal">

**The memory for keys and values.** There were 32 sets, now there are 8.

Each word still asks 32 questions. Each question still meets the key of every earlier word. So the number of scores stays the same. Only the *notes* that they read exist fewer times.

</div>
</predict-q>

## Play

The box has the settings of Mistral 7B: 32 layers, 32 query heads, 128 numbers per key. In the picture the upper row holds the query heads, the lower row the heads for keys and values.

1. Start with 32 below, one for each query head. Go down to 8. What happens to the bytes per token?
2. Go down to 1. How much does the last step save compared with the first?
3. Watch the line "scores". When does it change?

<share-board id="sboard"></share-board>

The player follows query head 13 in the model you chose.

<flow-player flow="share-the-notes" input-from="#sboard" title="Which notes does head 13 read?"></flow-player>

## The idea

### Questions are cheap, notes are not

A head has three parts with different lives.

- A **query** is used once, when its token is new. Then it is gone.
- A **key** and a **value** are kept until the conversation ends, and they are read again for every new token.

So if you want to save, save on keys and values. Keep many query heads, and give them fewer **KV heads**: heads that produce keys and values.

<figure class="hand-note">
<svg viewBox="0 0 440 262" role="img" aria-label="Four query heads. Multi-head: four KV heads. Grouped: two KV heads, each used by two query heads. Multi-query: one KV head for all.">
  <text x="14" y="32" font-size="18">Q Q Q Q</text>
  <path class="ink" d="M20 40 V62 M42 40 V62 M64 40 V62 M86 40 V62"/>
  <text x="14" y="82" font-size="18">K K K K</text>
  <text x="130" y="60" font-size="19">multi-head: 4 of 4</text>
  <text x="14" y="122" font-size="18">Q Q Q Q</text>
  <path class="ink hl" d="M20 130 L30 152 M42 130 L32 152 M64 130 L74 152 M86 130 L76 152"/>
  <text x="24" y="172" font-size="18">K</text>
  <text x="68" y="172" font-size="18">K</text>
  <text x="130" y="150" font-size="19">grouped (GQA): 2 of 4</text>
  <text x="14" y="212" font-size="18">Q Q Q Q</text>
  <path class="ink" d="M20 220 L48 240 M42 220 L51 239 M64 220 L55 239 M86 220 L58 240"/>
  <text x="46" y="258" font-size="18">K</text>
  <text x="130" y="238" font-size="19">multi-query (MQA): 1 of 4</text>
</svg>
</figure>

Three names for one dial:

- As many KV heads as query heads: ordinary **multi-head attention**.
- One KV head for all: [[multi-query attention|multi-query-attention]], MQA, from 2019.
- Something between: **grouped-query attention**, from 2023.

Think of a team with one shared set of meeting notes. Everybody reads the same notes with their own question. The comparison stops here: the notes must now be written so that they serve *all* these questions. That is a restriction, and it can cost quality.

<predict-q id="i-cache" kind="number" answer="8">

A model has 24 query heads and 3 KV heads. How many times smaller is its cache than with one KV head for each query head?

<div slot="reveal">

**8.** 24 / 3. Each KV head serves a group of 8 query heads.

</div>
</predict-q>

## Code along

### Step 1: who reads which notes?

Groups are neighbours: with 8 query heads and 2 KV heads, the query heads 0 to 3 use KV head 0, and 4 to 7 use KV head 1.

<py-cell id="s1-group" title="Step 1 · find the group">
<script type="text/x-python" data-part="starter">
def group_of(h, heads, kv_heads):
    """The number of the KV head that query head h uses. All numbers start at 0."""
    per_group = ____                  # how many query heads share one KV head?
    return ____

for kv_heads in (8, 4, 2, 1):
    print(kv_heads, "KV heads:", [group_of(h, 8, kv_heads) for h in range(8)])
</script>
<script type="text/x-python" data-part="solution">
def group_of(h, heads, kv_heads):
    """The number of the KV head that query head h uses. All numbers start at 0."""
    per_group = heads // kv_heads     # how many query heads share one KV head?
    return h // per_group

for kv_heads in (8, 4, 2, 1):
    print(kv_heads, "KV heads:", [group_of(h, 8, kv_heads) for h in range(8)])
</script>
<script type="text/x-python" data-part="check">
_two = [group_of(h, 8, 2) for h in range(8)]
assert _two != [0, 1, 0, 1, 0, 1, 0, 1], "That deals the heads out in turn, like cards. A group consists of neighbours: 0, 0, 0, 0, 1, 1, 1, 1."
assert max(_two) < 2, f"There are only the KV heads 0 and 1, and you returned {max(_two)}. Divide h by the size of a group."
assert _two == [0, 0, 0, 0, 1, 1, 1, 1], f"With 2 KV heads the 8 query heads should use 0, 0, 0, 0, 1, 1, 1, 1. Yours: {_two}."
assert [group_of(h, 32, 8) for h in (0, 3, 4, 13, 31)] == [0, 0, 1, 3, 7], "With 32 and 8 a group has 4 heads: head 13 uses KV head 3."
</script>
<div data-hint>8 query heads and 2 KV heads make groups of 4. Heads 0 to 3 divided by 4, rounded down, give 0.</div>
<div data-hint><code>heads // kv_heads</code> and <code>h // per_group</code></div>
</py-cell>

### Step 2: two questions, one set of notes

`attend(Q, K, V)` is one finished head. Give each query head the keys and values of its group. The test: the two heads of the earlier lesson, "a living thing?" and "a description?", over the four words.

<py-cell id="s2-attend" title="Step 2 · shared keys and values" uses="attention,small_gpt,grouped_heads" needs="s1-group">
<script type="text/x-python" data-part="starter">
def grouped_attention(Qs, Ks, Vs):
    """Qs: one table per query head. Ks and Vs: one table per KV head. Returns one result per query head."""
    out = []
    for h, Q in enumerate(Qs):
        g = group_of(h, len(Qs), len(Ks))
        out.append(attend(Q, ____, ____))
    return out

who, how, K, V = (matmul(X, transpose(W)) for W in (WQ_WHO, WQ_HOW, WK, WV))
results = grouped_attention([who, how], [K], [V])        # 2 query heads, 1 KV head
for question, table in zip(("a living thing?", "a description?"), results):
    print(f"{question:16} slept collects [a thing, a description] =", rounded(table)[3])
</script>
<script type="text/x-python" data-part="solution">
def grouped_attention(Qs, Ks, Vs):
    """Qs: one table per query head. Ks and Vs: one table per KV head. Returns one result per query head."""
    out = []
    for h, Q in enumerate(Qs):
        g = group_of(h, len(Qs), len(Ks))
        out.append(attend(Q, Ks[g], Vs[g]))
    return out

who, how, K, V = (matmul(X, transpose(W)) for W in (WQ_WHO, WQ_HOW, WK, WV))
results = grouped_attention([who, how], [K], [V])        # 2 query heads, 1 KV head
for question, table in zip(("a living thing?", "a description?"), results):
    print(f"{question:16} slept collects [a thing, a description] =", rounded(table)[3])
</script>
<script type="text/x-python" data-part="check">
_other = [[k + 1 for k in row] for row in V]
_r = grouped_attention([who, how, who, how], [K, K], [V, _other])
assert len(_r) == 4, f"4 query heads give 4 results, however few KV heads there are. Yours: {len(_r)}."
assert rounded(_r[1])[3] == [0.2, 3.4], f"Query head 1 of 4 belongs to group 0. slept should collect [0.2, 3.4] and yours collects {rounded(_r[1])[3]}. Use the group number g as index, not h."
assert rounded(_r[2])[3] == [3.7, 1.32], f"Query head 2 of 4 belongs to group 1, whose values are 1 larger here: [3.7, 1.32]. Yours: {rounded(_r[2])[3]}. Keys AND values come from the group."
</script>
<div data-hint>Which entry of the lists <code>Ks</code> and <code>Vs</code> belongs to group <code>g</code>?</div>
<div data-hint><code>attend(Q, Ks[g], Vs[g])</code></div>
</py-cell>

`[2.7, 0.32]` and `[0.2, 3.4]`: exactly what two separate heads gave in the earlier lesson. One set of notes was enough for two questions, because a key here has a number for "living thing" *and* one for "description". Each query picks the number it cares about.

So sharing is not a loss by itself. It is a loss when the keys have too little room for all questions of the group.

### Step 3: make the matrices smaller

You have a model with one KV head per query head. For sharing, W_K and W_V need fewer rows. The GQA paper **averages** the heads of a group: row 1 of the new head is the average of row 1 of all old heads in the group, and so on.

A matrix here is a list of rows, first all rows of head 0, then all of head 1. `size` is the number of rows per head.

<py-cell id="s3-share" title="Step 3 · average the heads of a group">
<script type="text/x-python" data-part="starter">
def share(W, size, kv_heads):
    """W: the rows of all heads, one head after the other. Returns the rows of kv_heads heads."""
    heads = len(W) // size
    per_group = heads // kv_heads
    small = []
    for g in range(kv_heads):
        for r in range(size):
            # row r of every old head in group g
            rows = [W[____] for m in range(per_group)]
            small.append([sum(column) / per_group for column in zip(*rows)])
    return small

W = [[1, 1], [2, 2],  [3, 3], [4, 4],  [10, 10], [20, 20],  [30, 30], [40, 40]]     # 4 heads with 2 rows each
print(share(W, size=2, kv_heads=2))
print(share(W, size=2, kv_heads=1))
</script>
<script type="text/x-python" data-part="solution">
def share(W, size, kv_heads):
    """W: the rows of all heads, one head after the other. Returns the rows of kv_heads heads."""
    heads = len(W) // size
    per_group = heads // kv_heads
    small = []
    for g in range(kv_heads):
        for r in range(size):
            # row r of every old head in group g
            rows = [W[(g * per_group + m) * size + r] for m in range(per_group)]
            small.append([sum(column) / per_group for column in zip(*rows)])
    return small

W = [[1, 1], [2, 2],  [3, 3], [4, 4],  [10, 10], [20, 20],  [30, 30], [40, 40]]     # 4 heads with 2 rows each
print(share(W, size=2, kv_heads=2))
print(share(W, size=2, kv_heads=1))
</script>
<script type="text/x-python" data-part="check">
_s = share(W, 2, 2)
assert len(_s) == 4, f"2 KV heads with 2 rows each make 4 rows. Yours: {len(_s)}."
assert _s[0] != [1.5, 1.5], "You averaged row 0 and row 1 of the SAME head. Average row 0 of head 0 with row 0 of head 1: [1, 1] and [3, 3]."
assert _s == [[2, 2], [3, 3], [20, 20], [30, 30]], f"Expected [2, 2], [3, 3], [20, 20], [30, 30]. Yours: {_s}. The old head number m of group g is g * per_group + m, and its rows start at that number times size."
assert share(W, 2, 4) == W, "With as many KV heads as before, nothing should change."
</script>
<div data-hint>First find the number of the old head: group <code>g</code> starts at head <code>g * per_group</code>. A head starts at row <code>number * size</code>.</div>
<div data-hint><code>(g * per_group + m) * size + r</code></div>
</py-cell>

### Step 4: measure the cache

Now convert the small GPT and let it read 24 letters. `grouped_forward` is the forward pass you know. It stores each key once per KV head, and it asks *your* `group_of` who reads what.

<py-cell id="s4-cache" title="Step 4 · convert, run, count" uses="attention,small_gpt,grouped_heads" needs="s1-group,s3-share">
<script type="text/x-python" data-part="starter">
def convert(gpt, kv_heads):
    layers = []
    for layer in gpt["layers"]:
        layers.append({**layer, "WK": share(layer["WK"], SIZE, kv_heads),
                                "WV": ____})
    return {**gpt, "layers": layers}

gpt, text = make_gpt(), encode("the tired cat slept on t")
print("one head, one key:", SIZE, "numbers. Layers:", LAYERS, " letters:", len(text))
for kv_heads in (4, 2, 1):
    small = convert(gpt, kv_heads)
    cache = empty_cache(small)
    grouped_forward(small, text, cache, group_of)
    formula = ____                       # what should the cache hold? Use LAYERS, kv_heads, SIZE and len(text)
    print(f"{kv_heads} KV heads: {cache_numbers(cache):5,} numbers in the cache, formula {formula:5,}")
</script>
<script type="text/x-python" data-part="solution">
def convert(gpt, kv_heads):
    layers = []
    for layer in gpt["layers"]:
        layers.append({**layer, "WK": share(layer["WK"], SIZE, kv_heads),
                                "WV": share(layer["WV"], SIZE, kv_heads)})
    return {**gpt, "layers": layers}

gpt, text = make_gpt(), encode("the tired cat slept on t")
print("one head, one key:", SIZE, "numbers. Layers:", LAYERS, " letters:", len(text))
for kv_heads in (4, 2, 1):
    small = convert(gpt, kv_heads)
    cache = empty_cache(small)
    grouped_forward(small, text, cache, group_of)
    formula = 2 * LAYERS * kv_heads * SIZE * len(text)      # a key and a value, per layer, KV head and letter
    print(f"{kv_heads} KV heads: {cache_numbers(cache):5,} numbers in the cache, formula {formula:5,}")
</script>
<script type="text/x-python" data-part="check">
assert len(convert(gpt, 2)["layers"][0]["WV"]) == 16, "W_V must shrink like W_K: 2 KV heads with 8 rows each make 16 rows."
assert convert(gpt, 2)["layers"][0]["WV"] == share(gpt["layers"][0]["WV"], SIZE, 2), "WV must be made from layer['WV'], not from the keys."
assert formula != 384, "Half of it is missing: a key AND a value are stored."
assert formula == cache_numbers(cache) == 768, f"With 1 KV head the cache holds 768 numbers. Your formula says {formula}."
_c = empty_cache(gpt)
_same = grouped_forward(convert(gpt, 4), text, _c, group_of)
assert max(abs(a - b) for a, b in zip(_same, forward(gpt, text))) < 1e-9, "With 4 KV heads the model must give the same scores as before."
</script>
<div data-hint>The values are treated like the keys. For the formula: how many numbers does one letter leave behind in one KV head of one layer?</div>
<div data-hint><code>share(layer["WV"], SIZE, kv_heads)</code> and <code>2 * LAYERS * kv_heads * SIZE * len(text)</code></div>
</py-cell>

3,072, 1,536, 768. The cache shrinks exactly like the number of KV heads. And with 4 KV heads the model gives the same scores as the original, so the new forward pass is right.

<figure class="hand-note">
<svg viewBox="0 0 440 140" role="img" aria-label="Cache size is 2 times layers times KV heads times size times tokens. Query heads do not appear.">
  <text x="14" y="36" font-size="20">2 × layers × KV heads × size × tokens</text>
  <path class="ink hl" d="M122 45 Q166 52 212 44"/>
  <text x="14" y="82" font-size="20">query heads?</text>
  <path class="ink no" d="M10 78 L126 70"/>
  <text x="142" y="82" font-size="19">not in the formula</text>
  <text x="14" y="122" font-size="17" class="soft">have as many questions as you like</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: the wrong group.** A colleague writes the group rule as `h % kv_heads`. The query heads 0, 1, 2, 3 then use the KV heads 0, 1, 0, 1, and not 0, 0, 1, 1. The model is the same, converted to 2 KV heads.

<predict-q id="b1-p" kind="choice">

What happens?

- An error, because the shapes do not fit
- The same scores, because all KV heads are used equally often
- <span data-correct>Other scores, and no error</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · neighbours or in turn" uses="attention,small_gpt,grouped_heads" needs="s4-cache">
<script type="text/x-python" data-part="starter">
def in_turn(h, heads, kv_heads):
    return h % kv_heads

small, scores = convert(gpt, 2), {}
for rule in (group_of, in_turn):
    cache = empty_cache(small)
    scores[rule] = grouped_forward(small, text, cache, rule)
    print(f"{rule.__name__:9} heads use {[rule(h, 4, 2) for h in range(4)]}, "
          f"cache {cache_numbers(cache)}, next letter {decode([best(scores[rule])])!r}")
print("largest difference between the scores:", round(max(abs(a - b) for a, b in zip(*scores.values())), 2))
</script>
</py-cell>

<div slot="why">

**Other scores, and no error.** The shapes are the same, the cache is the same size, and the next letter changes from `,` to `c`. Two query heads read notes that were written for others.

Neither rule is better in itself. A model *trained* with the second rule would work well. But a checkpoint, the file with the trained weights, belongs to one rule, and the file does not say which. In Hugging Face's code for Llama the rule is a function named `repeat_kv`, and its comment says that it equals `torch.repeat_interleave`: 0, 0, 1, 1. Copying the whole list of KV heads twice, one copy behind the other, gives 0, 1, 0, 1.

The test that finds it: run a few prompts through the original program and yours, and compare the scores, not the shapes.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: convert and ship.** The two heads from [the training exercise on multiple heads](#/l/3-transformer/multi-head-attention~two-heads-share-the-work) have learned a small task. Each has its own keys. The loss measures the error: 0 is perfect, and a head that asks nothing has 18. The trained pair has 0.04. We average both W_K, as in Step 3, and train nothing.

<predict-q id="b2-p" kind="choice">

What is the loss after the conversion?

- Still about 0.04
- <span data-correct>About 2.5</span>
- About 18

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · average, then look" uses="attention,small_gpt,grouped_heads" needs="s3-share">
<script type="text/x-python" data-part="starter">
questions, keys = trained_pair()                       # 2 query heads, each with its own W_K
print("own keys:          ", round(task_loss(questions, keys), 2))

one = share(keys[0] + keys[1], size=2, kv_heads=1)     # one W_K for both
print("averaged, as it is:", round(task_loss(questions, [one]), 2))

for steps in (3, 30):
    print(f"and {steps:2} training steps:", round(task_loss(*task_train(questions, [one], steps)), 2))
</script>
</py-cell>

<div slot="why">

**2.55, about 65 times the old loss.** Each query had learned to fit the keys of its *own* head. The average fits neither exactly.

Then look at the last lines. After 3 more steps the loss is 0.49, after 30 it is 0.04 again. One shared W_K is enough for this task. It only has to be learned.

The paper calls these extra steps [[uptraining]], and used 5% of the original training. So GQA is not a switch at serving time. `num_key_value_heads` in a config describes how the model was trained. Changing it in the file does not make the model cheaper. It makes the weights not fit.

</div>
</break-it>

## In real models

**One head first, groups later.** Multi-query attention came in 2019. Its author's reason was not arithmetic but "the memory-bandwidth cost of repeatedly loading the large 'keys' and 'values' tensors". The price: "only minor quality degradation". Four years later the GQA paper reported that MQA "can lead to quality degradation and training instability", and proposed the middle.

**What the paper measured.** T5 XXL, a model that reads a text and writes another, on seven tasks. The two smaller-cache versions were converted by averaging and uptrained with 5%:

| Model | KV heads | Time per sample | Average score over the seven tasks |
|---|---|---|---|
| T5 XXL, multi-head | one per query head | 1.51 s | 47.2 |
| T5 XXL, GQA | 8 | 0.28 s | 47.1 |
| T5 XXL, MQA | 1 | 0.24 s | 46.6 |

Eight KV heads kept almost all of the quality and almost all of the speed. <claim-tag kind="documented"></claim-tag> The authors name their limits: ROUGE, the score for the summaries, is "a flawed evaluation", they compared with no GQA model trained from scratch, and they tested only this kind of model, not one like GPT.

<right-now checked="2026-12-26">

**The dial in published models.** From each `config.json` on Hugging Face. The bytes are our arithmetic with 16-bit numbers. The Llama files come from copies published by NousResearch, because Meta's pages ask for a login.

| Model | Query heads | KV heads | Cache per token | Longest text, one conversation | The same without sharing |
|---|---|---|---|---|---|
| Llama 2 7B | 32 | 32 | 524,288 bytes | 4,096 tokens: 2.15 GB | 2.15 GB |
| Mistral-7B-v0.1 | 32 | 8 | 131,072 bytes | 32,768 tokens: 4.29 GB | 17.18 GB |
| Qwen2.5-7B-Instruct | 28 | 4 | 57,344 bytes | 32,768 tokens: 1.88 GB | 13.15 GB |
| Llama 3.1 8B | 32 | 8 | 131,072 bytes | 131,072 tokens: 17.18 GB | 68.72 GB |
| Qwen3-8B | 32 | 8 | 147,456 bytes | 40,960 tokens: 6.04 GB | 24.16 GB |

</right-now>

**What to do with this as an engineer**

1. When you compare two models for your own servers, read `num_key_value_heads` next to the number of parameters. It decides how many conversations fit beside the weights. [GPU serving](#/l/12-production/gpu-serving-and-autoscaling) uses such a number.
2. Do not expect a faster first token from GQA. Reading the prompt is limited by arithmetic, and the scores are all still there.
3. When you load weights into your own code, test the group rule with real prompts.

## Go deeper

### What gets cheaper, and what does not

| Part | With fewer KV heads |
|---|---|
| Queries, W_Q, W_O | the same |
| W_K and W_V | smaller, in proportion |
| Keys and values computed per token | fewer, in proportion |
| Scores: every query head against every earlier token | **the same** |
| Mixing the values | the same: each query head still makes its own mix |
| KV cache: memory, and bytes read per new token | smaller, in proportion |

So the quadratic part of [the last lesson](#/l/4-architectures/why-attention-is-expensive) is untouched. GQA attacks the straight line: memory that grows with each token.

The weights shrink a little too. If Mistral had 32 KV heads, W_K and W_V would hold 2 × 4,096 × 24 × 128 more numbers per layer, 805 million in all layers. The model would have 8.05 billion weights, not 7.24.

### How much time does it save?

[Prefill and decode](#/l/7-inference/prefill-and-decode) explained why a GPU is mostly waiting while a model writes: for each token it must bring all weights from memory. `pass_ms(1)` is that time for Mistral on an H100 in the best case, 4.32 ms. The cache must be brought as well. How much does the dial change?

<py-cell id="d1-pace" title="Exercise · the time of one new token" uses="two_phases">
<script type="text/x-python" data-part="starter">
def cache_bytes(kv_heads, tokens, layers=32, size=128, bytes_per_number=2):
    return ____

def step_ms(kv_heads, tokens):
    """Best case for one new token: read the weights, then read the whole cache."""
    return pass_ms(1) + 1000 * ____ / H100["bytes"]          # H100["bytes"]: bytes per second

for tokens in (1024, 32768):
    print(f"{tokens:6,} tokens in the cache:", "  ".join(f"{kv} KV heads {step_ms(kv, tokens):.2f} ms" for kv in (32, 8, 1)))
</script>
<script type="text/x-python" data-part="solution">
def cache_bytes(kv_heads, tokens, layers=32, size=128, bytes_per_number=2):
    return 2 * layers * kv_heads * size * bytes_per_number * tokens

def step_ms(kv_heads, tokens):
    """Best case for one new token: read the weights, then read the whole cache."""
    return pass_ms(1) + 1000 * cache_bytes(kv_heads, tokens) / H100["bytes"]          # H100["bytes"]: bytes per second

for tokens in (1024, 32768):
    print(f"{tokens:6,} tokens in the cache:", "  ".join(f"{kv} KV heads {step_ms(kv, tokens):.2f} ms" for kv in (32, 8, 1)))
</script>
<script type="text/x-python" data-part="check">
assert cache_bytes(8, 1) != 65536, "Keys and values: one of the two is missing."
assert cache_bytes(8, 1) == 131072, f"Mistral with 8 KV heads: 131,072 bytes a token. Yours: {cache_bytes(8, 1):,}."
assert cache_bytes(8, 10) == 1310720, "10 tokens need 10 times as much."
assert abs(step_ms(32, 32768) - 9.45) < 0.01, f"32 KV heads and 32,768 tokens: 17.18 GB at 3.35 TB a second are 5.13 ms, plus 4.32. Yours: {step_ms(32, 32768):.2f} ms."
</script>
<div data-hint>The formula from Step 4, now in bytes. The time is bytes divided by bytes per second.</div>
<div data-hint><code>2 * layers * kv_heads * size * bytes_per_number * tokens</code> and <code>cache_bytes(kv_heads, tokens)</code></div>
</py-cell>

With 1,024 tokens it hardly matters: 4.48, 4.36 and 4.33 ms. With 32,768 tokens the dial is worth something: **9.45 ms with 32 KV heads, 5.61 with 8, 4.48 with 1**. From 32 to 8 you save 3.8 ms, from 8 to 1 only another 1.1. The paper found the same shape on its own machines: going from 1 to 8 groups "adds modest inference overhead", and the cost rises towards the full number.

(A calculation of the best case, not a measurement. We count the weights as equal in all three. And this is one conversation. On a server with many conversations at once, each brings its own cache and the weights are read once for all, so the share of the caches is larger.)

### Uptraining in small: does the start matter?

The paper compared three ways to get the shared W_K: the average of the old heads, the first old head, and fresh random numbers. The average worked best. You can run the same comparison on the toy task.

<py-cell id="d2-steps" title="Exercise · how many steps until it is good again?" uses="attention,small_gpt,grouped_heads" needs="s3-share">
<script type="text/x-python" data-part="starter">
def steps_needed(questions, wk, goal=0.2, limit=60):
    """Train one shared W_K (and the questions) until the loss is at most `goal`."""
    keys, steps = [wk], 0
    while ____ and steps < limit:
        questions, keys = ____                         # one more step
        steps += 1
    return steps

questions, keys = trained_pair()
starts = {"average": share(keys[0] + keys[1], size=2, kv_heads=1), "first head": keys[0], "fresh": small_matrix(new_rng(7))}
for name, wk in starts.items():
    print(f"{name:10} loss at the start {task_loss(questions, [wk]):5.2f}, steps to 0.2: {steps_needed(questions, wk)}")
</script>
<script type="text/x-python" data-part="solution">
def steps_needed(questions, wk, goal=0.2, limit=60):
    """Train one shared W_K (and the questions) until the loss is at most `goal`."""
    keys, steps = [wk], 0
    while task_loss(questions, keys) > goal and steps < limit:
        questions, keys = task_train(questions, keys, 1)                         # one more step
        steps += 1
    return steps

questions, keys = trained_pair()
starts = {"average": share(keys[0] + keys[1], size=2, kv_heads=1), "first head": keys[0], "fresh": small_matrix(new_rng(7))}
for name, wk in starts.items():
    print(f"{name:10} loss at the start {task_loss(questions, [wk]):5.2f}, steps to 0.2: {steps_needed(questions, wk)}")
</script>
<script type="text/x-python" data-part="check">
_avg = starts["average"]
assert steps_needed(questions, _avg, goal=100) == 0, "The loss is already below 100, so no step is needed. Test the loss before you train."
_n = steps_needed(questions, _avg)
assert _n != 60, "You ran into the limit. Does task_train get the newest questions and keys each time, and do you store what it returns?"
assert _n == 8, f"The average should need 8 steps. Yours: {_n}. Train 1 step per round, with task_train(questions, keys, 1)."
</script>
<div data-hint>Go on while the loss is still above the goal. <code>task_train</code> returns new questions and new keys.</div>
<div data-hint><code>task_loss(questions, keys) > goal</code> and <code>task_train(questions, keys, 1)</code></div>
</py-cell>

8 steps from the average, 16 from the first head, 12 from fresh numbers. The paper explains the order: the average keeps the most of what the old model knew.

Be careful with this result. It is one toy with one seed. In the script we repeated the conversion for six seeds. The average had the lowest loss *right after* the conversion in all six. After 30 steps the three starts were about equal in five of six. Between "first" and "fresh" there was no steady winner. The paper's own result comes from real models. Ours only shows that you can expect it.

### How many KV heads?

- **The number of query heads must be divisible by it.** Otherwise the groups are not equal. That is why you see 32 / 8, 28 / 4 and 9 / 3.
- **It is chosen before training.** Or before uptraining, which costs a part of the training again. For T5 XXL, 5% took "approximately 600 TPUv3 chip-days".
- **More savings help less and less.** The weights still have to be read. In our calculation, 8 KV heads save three quarters of the time that sharing can save at all.
- **More room for keys helps quality.** One KV head must serve all questions with a single short vector. The paper found that GQA was already usable right after the conversion, while MQA needed uptraining first.
- **Splitting over several GPUs.** A layer cut into 8 parts wants one KV head for each part. With a single KV head all parts keep a copy, and the saving shrinks. The paper gives this as another reason for groups.

### Where it applies

The gain exists where a model writes token by token and reads old notes. In a model that reads a whole text once, such as [an encoder](#/l/3-transformer/encoders-and-bert), there is no cache. The authors used GQA only in the writing half of T5 for this reason.

Other ways to shrink the notes: [multi-head latent attention](#/l/4-architectures/multi-head-latent-attention) stores a compressed form, and [sliding windows](#/l/4-architectures/sliding-window-and-sparse-attention) keep fewer tokens. Storing the numbers with fewer bits works on top of any of them.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| The model loads, shapes fit, text is poor or nonsense | The group rule: in turn, not neighbours | Print `group_of` for all heads. Compare scores with the original program |
| The measured cache is as large as without GQA | Keys were repeated for each query head *before* they were stored | Store first, repeat when you read. Count the numbers in the cache, as in Step 4 |
| The memory estimate is 4 times too high | `num_attention_heads` used for the cache | Use `num_key_value_heads`. If it is missing, both are equal |
| Error when loading: the W_K matrix has the wrong shape | `num_key_value_heads` in the config was changed | It must be the number from training |
| Good after conversion on short tests, worse on real tasks | No uptraining, or too little | Run your own tests before and after |
| The first token is not faster | Nothing is wrong. Prefill is limited by arithmetic | Measure both phases separately |

### Harder exercises

1. Convert the small GPT by taking the *first* head of each group instead of the average. Does the size of the cache change? (No. Only the numbers in it.)
2. A model has 48 query heads. Which numbers of KV heads are possible? (Every divisor of 48: 1, 2, 3, 4, 6, 8, 12, 16, 24 and 48.)
3. Change `grouped_forward` so that it repeats keys for all query heads before it stores them. What does `cache_numbers` say for 2 KV heads? (3,072, as if nothing were shared. The scores stay right, and that is why this bug stays hidden.)
4. A GPU has 24 GB. The weights of a model take 16 GB, and its cache needs 131,072 bytes per token. How many conversations of 8,192 tokens fit, and how many with 4 times as many KV heads? (8 GB / 1.07 GB: 7. With 4.29 GB each: 1. Without counting anything else that needs memory.)

We did not run exercises 1 and 3. Their answers follow from the code.

### Interview questions

**What is grouped-query attention?** Query heads are divided into groups, and each group shares one key head and one value head. With one group it is multi-query attention, with as many groups as heads it is ordinary multi-head attention.

**Why share keys and values and not queries?** Keys and values of all old tokens are stored and read again for each new token. Queries are used once. So only keys and values cost memory and bandwidth over time.

**Does it make attention less than quadratic?** No. Each query head still computes a score for each earlier token. It divides the size of the KV cache by a constant.

**Can I turn it on for a model I have?** Not by changing the config. You can average the key and value heads of each group, but then the model needs more training. In the paper this was 5% of the original.

**Which phase gets faster?** Decode, most of all with long texts, many conversations, or both, because less has to be read from memory for each token. Prefill hardly changes.

**Two models have 7 billion parameters. Which one serves more users per GPU?** Compare layers × KV heads × numbers per head. Qwen2.5 7B needs 57,344 bytes per token, Mistral 7B 131,072.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What do the query heads of a group share, and what does each still have for itself?

<div slot="answer">

They share one key head and one value head. Each has its own queries, so its own scores, shares and result.

</div>
</recall-q>
<recall-q id="r2">

A model goes from 32 to 8 KV heads. What becomes 4 times smaller, and what stays the same?

<div slot="answer">

The KV cache: its memory, and the bytes read for each new token. W_K and W_V too. The number of scores stays the same, so attention is still quadratic.

</div>
</recall-q>
<recall-q id="r3">

Why can you not switch a finished model to fewer KV heads by editing its config?

<div slot="answer">

The weights were trained for their own number of KV heads and would not fit. You can average the heads of each group, but the queries learned to fit the old keys. The model must be trained a little more.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="gqa-paper,mqa-paper,hf-modeling-llama"></res-list>
