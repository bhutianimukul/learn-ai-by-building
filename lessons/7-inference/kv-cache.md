---
id: 7-inference/kv-cache
title: The KV cache
build: A store for keys and values. You add it to one attention head, plug that head into a small GPT, and run it beside the version that reads everything again.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["generate-loop", "dot-product", "softmax"]
widget: kv-cache
sources:
  - Raschka, Understanding and Coding the KV Cache in LLMs from Scratch | https://magazine.sebastianraschka.com/p/coding-the-kv-cache-in-llms | 2025-06-17
  - Hugging Face Transformers, Caching | https://huggingface.co/docs/transformers/main/en/cache_explanation | opened 2026-12-26
  - Hugging Face Transformers, Cache strategies | https://huggingface.co/docs/transformers/main/en/kv_cache | opened 2026-12-26
  - Kwon et al., Efficient Memory Management for LLM Serving with PagedAttention | https://arxiv.org/abs/2309.06180 | 2023
  - Mistral-7B-v0.1, config.json | https://huggingface.co/mistralai/Mistral-7B-v0.1/blob/main/config.json | opened 2026-12-26
---

In [the last lesson](#/l/7-inference/prefill-and-decode) a decode pass read one token and no more. It could, because the model "kept notes" about everything before. You used the notes as a closed box.

Now you open it. Inside are two lists for every head: the keys and the values of all tokens so far. That is the [[KV cache|kv-cache]], and it takes about ten lines.

### What runs on this page

- **The four words and the hand-made head** of [the attention lessons](#/l/3-transformer/scaling-and-the-causal-mask), so that you can check every number.
- **The small GPT of the last lesson**: random weights, never trained, letters as tokens. It writes nonsense. A cache does not care whether the text makes sense.
- **Memory sizes of four real models**, calculated from their published settings. Those models do not run here.
- All printed numbers come from a terminal run of the code on this page. Times depend on the machine.

## Predict

A model without a cache reads the whole text again for every new token. The prompt has 1,000 tokens, the answer 200.

<predict-q id="p-total" kind="choice">

How many tokens go through the model, all passes together?

- 1,200
- About 12,000
- <span data-correct>About 220,000</span>

<div slot="reveal">

**219,900.** The first pass reads 1,000 tokens, the second 1,001, the last 1,199. Added up, that is 219,900.

With a cache it is 1,199: the prompt once, and then each new token once, except the last, which nobody has to read. That is 183 times less.

</div>
</predict-q>

## Play

The sentence grows word by word. Choose which word arrives now.

1. Go from `the` to `slept` with the cache **on**. How many rows are computed at each step?
2. Switch the cache **off** and do it again. Which rows are computed more than once?
3. Compare what `slept` collects in both cases.

<notes-board id="nboard"></notes-board>

The player shows how the word you chose uses the store.

<flow-player flow="ask-the-store" input-from="#nboard" title="A new word asks the store"></flow-player>

## The idea

### What a new word needs from the old ones

Remember the three roles. A word's **query** says what it looks for. Its **key** says what it offers. Its **value** is what it hands over.

A new word arrives at the end. Its query is compared with the keys of all words. Then it collects their values. So from every *old* word it needs exactly two things: the key and the value.

These two never change. A key is computed from its own word's vector. That vector depends only on this word and on earlier ones, because of [the causal mask](#/l/3-transformer/scaling-and-the-causal-mask~the-mask-once-more): nobody looks at the future. So when a word is added at the end, all old keys and values stay as they are, in every layer.

What is computed once and never changes can be stored.

<figure class="hand-note">
<svg viewBox="0 0 440 220" role="img" aria-label="Old words: keep key and value. New word: its key and value are added to the store. Its query asks all stored keys and is then thrown away.">
  <text x="14" y="36" font-size="20">old words</text>
  <text x="150" y="36" font-size="20">K  V</text>
  <path class="ink" d="M142 14 h62 v34 h-62 z"/>
  <text x="222" y="36" font-size="18">kept from earlier</text>
  <text x="14" y="100" font-size="20">new word</text>
  <text x="150" y="100" font-size="20">K  V</text>
  <path class="ink hl" d="M172 78 L172 56 M165 64 L172 53 L179 64"/>
  <text x="222" y="100" font-size="18">added to the store</text>
  <text x="14" y="156" font-size="20">its query</text>
  <text x="150" y="156" font-size="18">asks all keys, then it is gone</text>
  <text x="14" y="202" font-size="17" class="soft">one row of work per word, not a whole table</text>
</svg>
</figure>

### Why not store more?

The queries? The old ones have been answered, and nobody asks them again. The shares and results of old words? Later words do not look at them. They look at keys and values only.

This is a cache in the sense you know: memory in exchange for time. Two things are unusual. There are no misses, because the next step needs *everything* in it. And there is no lookup name: nothing in it says which text it belongs to. Remember that for Experiment 1.

<predict-q id="i-grow" kind="number" answer="4">

In our head a key has 2 numbers and a value has 2 numbers. By how many numbers does the store grow with each word?

<div slot="reveal">

**4**, always. The store grows in a straight line with the text. A real model has many heads and layers, so it is 4 times something large. You calculate that in Go deeper.

</div>
</predict-q>

## Code along

Four steps. Loaded for the first two: the words `X`, our matrices, `matmul`, `transpose`, `softmax`, `head(X, WQ, WK, WV, scale=True)`, `show`.

### Step 1: what stays the same?

Trust, but check. Compute a table before and after a change, and list the rows that differ.

<py-cell id="s1-stay" title="Step 1 · which rows change?" uses="attention">
<script type="text/x-python" data-part="starter">
def changed_rows(before, after):
    """The positions that both tables have and where the rows differ."""
    return [t for t, (old, new) in enumerate(zip(before, after)) if ____]

def keys(words):
    return matmul(words, transpose(WK))

the, tired, cat, slept = X
print("slept arrives at the end:", changed_rows(keys([the, tired, cat]), keys([the, tired, cat, slept])))
print("tired becomes cat:       ", changed_rows(keys([the, tired, cat]), keys([the, cat, cat])))
</script>
<script type="text/x-python" data-part="solution">
def changed_rows(before, after):
    """The positions that both tables have and where the rows differ."""
    return [t for t, (old, new) in enumerate(zip(before, after)) if old != new]

def keys(words):
    return matmul(words, transpose(WK))

the, tired, cat, slept = X
print("slept arrives at the end:", changed_rows(keys([the, tired, cat]), keys([the, tired, cat, slept])))
print("tired becomes cat:       ", changed_rows(keys([the, tired, cat]), keys([the, cat, cat])))
</script>
<script type="text/x-python" data-part="check">
_r = changed_rows([[1], [2], [3]], [[1], [5], [3], [4]])
assert _r != [0, 2], "Those are the rows that stayed the same. We want the ones that differ."
assert _r == [1], f"Only row 1 differs between [[1], [2], [3]] and [[1], [5], [3], [4]]. You returned {_r}."
</script>
<div data-hint>Two lists of numbers can be compared directly in Python.</div>
<div data-hint><code>old != new</code></div>
</py-cell>

Nothing changes when a word is added at the end. When a word in the middle changes, its key changes. In a model with several layers the later rows change too, because they looked at it. Keep both lines in mind.

### Step 2: one new word

`q`, `k` and `v` belong to the new word only. The store holds the old keys and values.

<py-cell id="s2-one" title="Step 2 · ask the store" uses="attention">
<script type="text/x-python" data-part="starter">
def one_new_word(q, k, v, store):
    """What the new word collects. The store grows by one row."""
    store["K"].append(k)
    store["V"].append(v)
    scores = [dot(q, key) / len(k) ** 0.5 for key in ____]
    shares = softmax(scores)
    return matmul([shares], ____)[0]

store = {"K": [], "V": []}
for word, x in zip(WORDS, X):
    q, k, v = (matmul([x], transpose(W))[0] for W in (WQ, WK, WV))
    print(f"{word:6} collects {rounded([one_new_word(q, k, v, store)])[0]}, rows in the store: {len(store['K'])}")

show("the whole table at once", head(X, WQ, WK, WV, scale=True)[1])
</script>
<script type="text/x-python" data-part="solution">
def one_new_word(q, k, v, store):
    """What the new word collects. The store grows by one row."""
    store["K"].append(k)
    store["V"].append(v)
    scores = [dot(q, key) / len(k) ** 0.5 for key in store["K"]]
    shares = softmax(scores)
    return matmul([shares], store["V"])[0]

store = {"K": [], "V": []}
for word, x in zip(WORDS, X):
    q, k, v = (matmul([x], transpose(W))[0] for W in (WQ, WK, WV))
    print(f"{word:6} collects {rounded([one_new_word(q, k, v, store)])[0]}, rows in the store: {len(store['K'])}")

show("the whole table at once", head(X, WQ, WK, WV, scale=True)[1])
</script>
<script type="text/x-python" data-part="check">
_s = {"K": [], "V": []}
_o = [one_new_word(*(matmul([x], transpose(W))[0] for W in (WQ, WK, WV)), _s) for x in X]
_w = head(X, WQ, WK, WV, scale=True)[1]
assert _o[3] != [0, 0], "slept collected nothing: it saw only itself. Its query must meet every key in the store."
assert rounded(_o, 9) == rounded(_w, 9), f"slept should collect {rounded(_w)[3]}, as in the whole table. Yours: {rounded(_o)[3]}. Keys for the scores, values for the mix."
</script>
<div data-hint>The new word is in the store already. It looks at every row there, also at its own.</div>
<div data-hint><code>store["K"]</code> for the scores, <code>store["V"]</code> for the mix.</div>
</py-cell>

`slept` collects `[2.7, 0.32]`, the same as in the full table. On the way, its query `[1, 0]` met the four keys and got the scores 0, 0, 2.12 and 0.71. Softmax made the shares 0.08, 0.08, 0.67 and 0.16, so `cat` gets the most, two thirds. Look for the mask in your code. There is none. The future is not hidden here. It is simply not in the store yet.

### Step 3: several new words

The prompt arrives as a whole, so the head must also take many new words at once. Now the mask is back: new word 0 must not see new word 1. How many rows of the store may new word `i` see?

<py-cell id="s3-many" title="Step 3 · a head for prompt and answer" uses="attention,small_gpt">
<script type="text/x-python" data-part="setup">
gpt = make_gpt()
</script>
<script type="text/x-python" data-part="starter">
def my_head(Q, K, V, store):
    """Q, K, V: one row per NEW word. Returns one row per new word."""
    past = len(store["K"])                       # words from earlier passes
    store["K"] += K
    store["V"] += V
    out = []
    for i, q in enumerate(Q):
        seen = ____                              # how many rows of the store word i may look at
        scores = [dot(q, key) / len(q) ** 0.5 for key in store["K"][:seen]]
        out.append(matmul([softmax(scores)], store["V"][:seen])[0])
    return out

cache = new_cache(gpt)                           # one store for every head of every layer
forward(gpt, encode("the tired c"), cache, head=my_head)
scores = forward(gpt, encode("at"), cache, head=my_head)
print("letters in the cache:", cache_length(cache))
print("next letter:", repr(LETTERS[best(scores)]), " without a cache:", repr(LETTERS[best(forward(gpt, encode("the tired cat")))]))
</script>
<script type="text/x-python" data-part="solution">
def my_head(Q, K, V, store):
    """Q, K, V: one row per NEW word. Returns one row per new word."""
    past = len(store["K"])                       # words from earlier passes
    store["K"] += K
    store["V"] += V
    out = []
    for i, q in enumerate(Q):
        seen = past + i + 1                              # how many rows of the store word i may look at
        scores = [dot(q, key) / len(q) ** 0.5 for key in store["K"][:seen]]
        out.append(matmul([softmax(scores)], store["V"][:seen])[0])
    return out

cache = new_cache(gpt)                           # one store for every head of every layer
forward(gpt, encode("the tired c"), cache, head=my_head)
scores = forward(gpt, encode("at"), cache, head=my_head)
print("letters in the cache:", cache_length(cache))
print("next letter:", repr(LETTERS[best(scores)]), " without a cache:", repr(LETTERS[best(forward(gpt, encode("the tired cat")))]))
</script>
<script type="text/x-python" data-part="check">
def _parts(*sizes):
    _st, _at, _out = {"K": [], "V": []}, 0, []
    for _n in sizes:
        _out += my_head(*(matmul(X[_at:_at + _n], transpose(W)) for W in (WQ, WK, WV)), _st)
        _at += _n
    return rounded(_out, 9)
_w = rounded(head(X, WQ, WK, WV, scale=True)[1], 9)
assert _parts(4)[:2] == _w[:2], "In the first pass a word sees later words of the prompt. Word i may see what was there before, and the new words up to itself."
assert _parts(4) == _w, "Four words in one pass give another result than the full table. Word i also sees itself: count it."
assert _parts(2, 2) == _w, "The first pass is right, the second is not. Add the words that were in the store before this pass."
_a, _b = scores, forward(gpt, encode("the tired cat"))
assert max(abs(p - q) for p, q in zip(_a, _b)) < 1e-9, "The GPT gives other scores with your head."
</script>
<div data-hint>In the first pass <code>past</code> is 0, and word 0 sees 1 row, word 1 sees 2.</div>
<div data-hint><code>past + i + 1</code></div>
</py-cell>

That is a complete KV cache. It has one store for every head of every layer: 2 layers × 4 heads = 8 stores here.

The model itself needs one more change, and `forward` has it already: the first new letter gets the position `cache_length(cache)`, not 0. You saw what happens otherwise in [RoPE](#/l/3-transformer/rope~break-it).

### Step 4: side by side

<py-cell id="s4-race" title="Step 4 · with and without" uses="attention,small_gpt">
<script type="text/x-python" data-part="setup">
from time import perf_counter
gpt = make_gpt()
</script>
<script type="text/x-python" data-part="starter">
def tokens_read(prompt, new, cached):
    """How many tokens go through the model for `new` tokens, all passes together."""
    if cached:
        return ____
    return sum(range(prompt, prompt + new))         # prompt, prompt + 1, ... one more in each pass

def run(prompt, new, cached):
    text, cache = list(prompt), new_cache(gpt)
    feed, start = text, perf_counter()
    for _ in range(new):
        scores = forward(gpt, feed, cache) if cached else forward(gpt, text)
        text = text + [best(scores)]
        feed = text[-1:]
    return decode(text[len(prompt):]), perf_counter() - start

prompt = encode("the tired cat slept")
for cached in (False, True):
    answer, seconds = run(prompt, 20, cached)
    print(f"cache {cached!s:5}: {answer}   {tokens_read(19, 20, cached):4} letters read, {seconds * 1000:4.0f} ms")
</script>
<script type="text/x-python" data-part="solution">
def tokens_read(prompt, new, cached):
    """How many tokens go through the model for `new` tokens, all passes together."""
    if cached:
        return prompt + new - 1
    return sum(range(prompt, prompt + new))         # prompt, prompt + 1, ... one more in each pass

def run(prompt, new, cached):
    text, cache = list(prompt), new_cache(gpt)
    feed, start = text, perf_counter()
    for _ in range(new):
        scores = forward(gpt, feed, cache) if cached else forward(gpt, text)
        text = text + [best(scores)]
        feed = text[-1:]
    return decode(text[len(prompt):]), perf_counter() - start

prompt = encode("the tired cat slept")
for cached in (False, True):
    answer, seconds = run(prompt, 20, cached)
    print(f"cache {cached!s:5}: {answer}   {tokens_read(19, 20, cached):4} letters read, {seconds * 1000:4.0f} ms")
</script>
<script type="text/x-python" data-part="check">
_n = tokens_read(1000, 200, True)
assert _n != 1200, "One too many. The last new token is chosen, but no pass has to read it."
assert _n != 200 and _n != 199, "The prompt is missing. It must be read once, in the first pass."
assert _n == 1199, f"1,000 in and 200 out: 1,000 + 199 = 1,199. Yours: {_n}."
assert run(prompt, 6, True)[0] == run(prompt, 6, False)[0], "The two runs wrote different text."
</script>
<div data-hint>The first pass reads the prompt. How many passes with one token follow?</div>
<div data-hint><code>prompt + new - 1</code></div>
</py-cell>

Same nonsense, letter for letter. Without the cache 570 letters go through the model, with it 38: 15 times fewer. In one run on our machine that was 565 ms against 33. And the gap grows with the answer: for 40 new letters it is 1,540 against 58.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="Without a cache each pass reads a longer text. With a cache each pass after the first reads one token.">
  <text x="14" y="30" font-size="18">without</text>
  <path class="ink" d="M100 24 h60 M100 38 h72 M100 52 h84 M100 66 h96"/>
  <text x="14" y="112" font-size="18">with</text>
  <path class="ink hl" d="M100 106 h60 M100 120 h10 M100 134 h10 M100 148 h10"/>
  <text x="14" y="180" font-size="16" class="soft">same text, 570 against 38</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: the next customer.** One person's text was `the tired cat`. The answer is done. Then another person sends `the slept`, and somebody forgot to empty the store.

With an empty store, `slept` would collect `[0, 0]` here: there is no cat in the second text.

<predict-q id="b1-p" kind="choice">

What happens with the full store?

- An error. The sizes do not fit
- `[0, 0]`. The new words cannot see another text
- <span data-correct>`slept` collects the cat of the first person</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a store that was not emptied" uses="attention,small_gpt">
<script type="text/x-python" data-part="starter">
the, tired, cat, slept = X
def send(words, store):
    return rounded(head_with_cache(*(matmul(words, transpose(W)) for W in (WQ, WK, WV)), store))

store = {"K": [], "V": []}
send([the, tired, cat], store)                                    # the first person
print("slept, full store: ", send([the, slept], store)[1])        # the second person
print("slept, empty store:", send([the, slept], {"K": [], "V": []})[1])
</script>
</py-cell>

<div slot="why">

**`[2.5, 0.3]`: a thing, and even a bit of tiredness.** The second person's word looked at the first person's words. No size is wrong, so there is no error. The store is only a list of rows, and nothing in it says whose they are.

In Raschka's code there is a `reset_cache` for this. Without it, he writes, a new prompt "will attend to stale keys left over from the previous sequence". On a server with many users it is worse than a wrong answer: one user's text leaks into another's. So a cache belongs to exactly one text. Create it with the request, and never keep it in a global variable.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a quick correction.** The text is `the tired cat`, and it is in the store. The user changes `cat` to `the`. The program changes the text on the screen and goes on with `slept`.

<predict-q id="b2-p" kind="choice">

What does `slept` find?

- Nothing alive. The cat is gone from the text
- <span data-correct>The cat. The model reads the store, not the text</span>
- A mix of both words

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the text changed, the store did not" uses="attention,small_gpt">
<script type="text/x-python" data-part="starter">
the, tired, cat, slept = X
def send(words, store):
    return rounded(head_with_cache(*(matmul(words, transpose(W)) for W in (WQ, WK, WV)), store))

store = {"K": [], "V": []}
send([the, tired, cat], store)
text = [the, tired, the]                       # the correction, on the screen only
print("as it runs:   ", send([slept], store)[0])
print("as it should: ", send(text + [slept], {"K": [], "V": []})[3])

for table in store.values():                   # the repair: cut the store at the first changed word
    del table[2:]
print("cut and redo: ", send([the, slept], store)[1])
</script>
</py-cell>

<div slot="why">

**`[2.7, 0.32]`: the cat is still there.** After the first pass the model never looks at your text again. The store *is* the text, as far as the model is concerned.

The repair follows from Step 1. Everything before the first change is still right. Everything from there on must go, and be read again. That is why one changed word near the start of a long prompt costs nearly the whole prefill, and a changed word at the end almost nothing.

</div>
</break-it>

## In real models

**The same ten lines.** This is the core of Sebastian Raschka's version in PyTorch:

```python
self.cache_k = torch.cat([self.cache_k, keys_new], dim=1)
self.cache_v = torch.cat([self.cache_v, values_new], dim=1)
```

It is your `store["K"] += K`. For a model with 124 million weights and 200 new tokens he reports "a ~5x speed-up" on the CPU of a Mac Mini. He lists the price too: more complex code, more memory, and no use in training.

**In a library.** Hugging Face Transformers has classes for it. `DynamicCache`, the default, grows with the text, like ours. `StaticCache` reserves room for the longest text at the start. Its documentation draws the comparison of this lesson: without caching, the cost of attention per step "is quadratic with sequence length", with caching it "is linear".

**Without a cache nothing breaks.** The text is the same. So a switched-off cache shows up only as time. Many published configs have a line `"use_cache": true`. All three from Mistral, Qwen and SmolLM2 that we opened for this lesson have it.

**What the user of an API sees.** Your provider keeps such a cache while it writes your answer, and you never notice. Keeping it for your *next* request is a separate product with its own price: [prompt caching](#/l/12-production/prompt-and-semantic-caching). How it finds the right store is [a lesson of its own](#/l/7-inference/prompt-caching).

**What to do with this as an engineer**

1. If a self-hosted model gets slower with every token, check first whether the cache is on.
2. Test it like any cache: the same text with and without, compared score by score and not only by the chosen token.
3. Plan memory for it. Weights are a fixed cost. The cache grows with every token of every open conversation.

<figure class="hand-note">
<svg viewBox="0 0 440 176" role="img" aria-label="One cache belongs to one text. The text changed at word t: keep the rows before t, delete the rest, read again.">
  <text x="14" y="36" font-size="20">one cache = one text</text>
  <path class="ink hl" d="M12 46 Q100 53 196 44"/>
  <text x="14" y="88" font-size="19">new text? empty it.</text>
  <text x="14" y="122" font-size="19">changed at word t? cut at t, read the rest.</text>
  <text x="14" y="156" font-size="17" class="soft">nothing in the store will warn you</text>
</svg>
</figure>

## Go deeper

### How large does it get?

Per token the cache holds a key and a value, in every layer, for every head that has its own. So:

```
bytes per token = 2 × layers × heads with their own K and V × numbers per head × bytes per number
```

The settings are published in each model's `config.json`. Two of the names need care. `num_attention_heads` counts the queries. `num_key_value_heads` counts the keys and values, and in many models it is smaller, because several query heads share one set. If it is missing, both are equal. How sharing works is [grouped-query attention](#/l/4-architectures/grouped-query-attention). Here you only count.

<py-cell id="d1-size" title="Exercise · read a config, get the bytes">
<script type="text/x-python" data-part="starter">
CONFIGS = {   # from each model's config.json on Hugging Face, opened 2026-12-26. "text" is the longest text it allows
    "GPT-2 (124M)":       {"hidden_size": 768,  "num_hidden_layers": 12, "num_attention_heads": 12, "text": 1024},
    "SmolLM2-135M":       {"hidden_size": 576,  "num_hidden_layers": 30, "num_attention_heads": 9,  "num_key_value_heads": 3, "text": 8192},
    "Mistral-7B-v0.1":    {"hidden_size": 4096, "num_hidden_layers": 32, "num_attention_heads": 32, "num_key_value_heads": 8, "text": 32768},
    "Qwen2.5-7B-Instruct": {"hidden_size": 3584, "num_hidden_layers": 28, "num_attention_heads": 28, "num_key_value_heads": 4, "text": 32768},
}

def bytes_per_token(config, bytes_per_number=2):
    size = config["hidden_size"] // config["num_attention_heads"]          # numbers in one key
    kv_heads = config.get("num_key_value_heads", ____)
    return ____

for name, config in CONFIGS.items():
    one = bytes_per_token(config)
    print(f"{name:20} {one:8,} bytes a token, {one * config['text'] / 1e9:5.2f} GB for {config['text']:,} tokens")
</script>
<script type="text/x-python" data-part="solution">
CONFIGS = {   # from each model's config.json on Hugging Face, opened 2026-12-26. "text" is the longest text it allows
    "GPT-2 (124M)":       {"hidden_size": 768,  "num_hidden_layers": 12, "num_attention_heads": 12, "text": 1024},
    "SmolLM2-135M":       {"hidden_size": 576,  "num_hidden_layers": 30, "num_attention_heads": 9,  "num_key_value_heads": 3, "text": 8192},
    "Mistral-7B-v0.1":    {"hidden_size": 4096, "num_hidden_layers": 32, "num_attention_heads": 32, "num_key_value_heads": 8, "text": 32768},
    "Qwen2.5-7B-Instruct": {"hidden_size": 3584, "num_hidden_layers": 28, "num_attention_heads": 28, "num_key_value_heads": 4, "text": 32768},
}

def bytes_per_token(config, bytes_per_number=2):
    size = config["hidden_size"] // config["num_attention_heads"]          # numbers in one key
    kv_heads = config.get("num_key_value_heads", config["num_attention_heads"])
    return 2 * config["num_hidden_layers"] * kv_heads * size * bytes_per_number

for name, config in CONFIGS.items():
    one = bytes_per_token(config)
    print(f"{name:20} {one:8,} bytes a token, {one * config['text'] / 1e9:5.2f} GB for {config['text']:,} tokens")
</script>
<script type="text/x-python" data-part="check">
_m = bytes_per_token(CONFIGS["Mistral-7B-v0.1"])
assert _m != 65536, "Half of it is missing. A token stores a key and a value, and each number has 2 bytes."
assert _m != 524288, "You counted all 32 query heads. Only 8 heads have their own keys and values."
assert _m != 4096, "That is one layer. Every layer has its own store."
assert _m == 131072, f"Mistral: 2 × 32 layers × 8 heads × 128 numbers × 2 bytes = 131,072. Yours: {_m:,}."
assert bytes_per_token(CONFIGS["GPT-2 (124M)"]) == 36864, "GPT-2 has no num_key_value_heads. Then every one of its 12 heads has its own keys and values."
</script>
<div data-hint>The second argument of <code>get</code> is the value when the name is missing: as many as there are query heads.</div>
<div data-hint><code>2 * config["num_hidden_layers"] * kv_heads * size * bytes_per_number</code></div>
</py-cell>

Mistral needs 131,072 bytes for each token: 131 kilobytes for a piece of a word. A full text of 32,768 tokens takes 4.29 GB, beside 14.48 GB of weights. Qwen is also called 7B and needs 57,344 bytes a token, less than half of that. So "a 7B model" tells you little about the memory for conversations. Read the config.

(These are upper limits for one long text, in 16-bit numbers. Mistral's config also has a `sliding_window` of 4,096: a program that uses it may keep fewer rows.) How many conversations then fit on one GPU is a sum you do in [Kubernetes for model servers](#/l/12-production/kubernetes-for-model-servers~does-the-model-fit-on-the-gpu).

### The cache is also read

A cache saves arithmetic, not transport. Each decode pass must bring all stored keys and values to the arithmetic units, on top of the weights. For Mistral with 8,192 tokens in the cache that is 1.07 GB more beside 14.48 GB. In the best-case calculator of the last lesson one pass takes 4.32 ms with an empty cache and **4.64 ms** with this one, 7% more.

So the pace drops a little as a conversation grows, with the cache on and everything right. With the cache off it is another league: every new token then costs a whole prefill of the text so far, 120 ms for 8,192 tokens in the same calculator.

### Cut and continue

Experiment 2 as a tool. The old text is in the cache. A new version of the text arrives. Keep the rows that both share, and read only the rest.

One trap: what if the new text is the same as the old one, or a shorter piece of it? Then nothing is left to read. But `forward` gives scores only for a token that it reads.

<py-cell id="d2-cut" title="Exercise · keep what is still true" uses="attention,small_gpt">
<script type="text/x-python" data-part="setup">
gpt = make_gpt()
</script>
<script type="text/x-python" data-part="starter">
def shared_start(old, new):
    """How many tokens at the start are the same in both."""
    n = 0
    while n < min(len(old), len(new)) and old[n] == new[n]:
        n += 1
    return n

def change_text(cache, old, new):
    """Bring the cache from the old text to the new one. Returns the scores and the number of tokens read."""
    keep = ____                                      # rows that may stay. At least one token must be read again
    for layer in cache:
        for store in layer:
            del store["K"][keep:], store["V"][keep:]
    return forward(gpt, new[keep:], cache), len(new) - keep

old = encode("the tired cat slept on the old red chair")
for text in ("the tired cat slept on the old big chair", "a tired cat slept on the old red chair", "the tired cat"):
    cache = new_cache(gpt)
    forward(gpt, old, cache)
    scores, read = change_text(cache, old, encode(text))
    print(f"{text:42} read {read:2} of {len(text):2}, right: {scores == forward(gpt, encode(text))}")
</script>
<script type="text/x-python" data-part="solution">
def shared_start(old, new):
    """How many tokens at the start are the same in both."""
    n = 0
    while n < min(len(old), len(new)) and old[n] == new[n]:
        n += 1
    return n

def change_text(cache, old, new):
    """Bring the cache from the old text to the new one. Returns the scores and the number of tokens read."""
    keep = min(shared_start(old, new), len(new) - 1)                                      # rows that may stay. At least one token must be read again
    for layer in cache:
        for store in layer:
            del store["K"][keep:], store["V"][keep:]
    return forward(gpt, new[keep:], cache), len(new) - keep

old = encode("the tired cat slept on the old red chair")
for text in ("the tired cat slept on the old big chair", "a tired cat slept on the old red chair", "the tired cat"):
    cache = new_cache(gpt)
    forward(gpt, old, cache)
    scores, read = change_text(cache, old, encode(text))
    print(f"{text:42} read {read:2} of {len(text):2}, right: {scores == forward(gpt, encode(text))}")
</script>
<script type="text/x-python" data-part="check">
def _try(a, b):
    _a, _b, _c = encode(a), encode(b), new_cache(gpt)
    forward(gpt, _a, _c)
    try:
        _s, _r = change_text(_c, _a, _b)
    except ValueError:
        raise AssertionError(f"From {a!r} to {b!r} nothing was left to read, so there are no scores. Keep at most len(new) - 1 rows.") from None
    assert cache_length(_c) == len(_b), f"After the change to {b!r} the cache should hold {len(_b)} rows. It holds {cache_length(_c)}."
    assert _s == forward(gpt, _b), f"From {a!r} to {b!r} the scores are wrong. Rows after the first difference must go."
    return _r
assert _try("the cat sat", "the dog sat") == 7, "From 'the cat sat' to 'the dog sat', 4 rows can stay and 7 letters must be read."
assert _try("the cat", "the cat") == 1, "For the same text, one letter must be read again and no more."
assert _try("the cat", "the") == 1, "For a shorter text, one letter must be read again and no more."
</script>
<div data-hint>Two limits: the shared start, and the new text without its last token. Take the smaller one.</div>
<div data-hint><code>min(shared_start(old, new), len(new) - 1)</code></div>
</py-cell>

`red` became `big` near the end: 9 of 40 letters are read. A different first letter: all 38. In the second case 37 letters are still the same text, only two places further left. That does not help. Their positions changed, and they looked at a different start.

This is the mechanism under every feature that "reuses" a prompt, and under *regenerate* and *edit message* in a chat program.

### Two answers from one prompt

You want two different answers to the same prompt. Reading the prompt once and going on twice is a good idea. In Python, this is the bug that waits for you:

```python
second = first                                       # one cache with two names
second = [[dict(store) for store in layer] for layer in first]      # still the same lists of rows
```

Both answers then write into the same lists, and each sees the tokens of the other. It is Experiment 1 again, inside one request. Copy the lists themselves: `{"K": store["K"][:], "V": store["V"][:]}`. The rows in them can be shared, because nobody changes a row. Servers use the same fact to share memory between answers: [Paged attention](#/l/7-inference/paged-attention).

### Grow, or reserve?

Our lists grow by `+=`. On a GPU an array has a fixed size. `torch.cat` makes a new, larger one and copies everything, in every pass. For Mistral, with 1,000 tokens in and 200 out, the copies add up to about 29 GB (219,900 rows of 131,072 bytes).

The other way is to reserve room for the longest text at the start and to fill it. Nothing is copied, and the shapes never change, which compilers like. The price is reserved memory that short answers never use. Transformers offers both, and says of the reserved one that it "should be very good if you generate with several sequence of more or less the same lengths". Between the two lies the idea of small blocks, which [Paged attention](#/l/7-inference/paged-attention) builds.

### Why not in training?

In training the model reads a complete text once and predicts the next token at every position at the same time. That is one pass, like a prefill. There is no second pass that could reuse something. And after each step the weights change, so every stored key would be wrong. The Transformers documentation is short about it: "Caching should only be used for inference."

### When the window is full

Our model has positions for 512 tokens, and `forward` refuses more. A common idea is to drop the oldest token and go on. With a table of positions, as in GPT-2, every remaining token then moves one place, and *all* stored rows are wrong. So the program reads the whole window again, for every new token: the cost of a model without a cache.

With [RoPE](#/l/3-transformer/rope) only distances count. Then the oldest rows can be dropped and the others stay. The result is not the same as reading the shorter text afresh, because the kept rows once looked at the dropped ones. Some models are trained for a window that slides. For the others it is an approximation that you must test.

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Right text, each token slower than the last | The cache is off, or the whole text is fed | Print the number of tokens in each pass |
| First answer good, second one strange | The cache was not emptied | Run the same prompt twice in one process |
| Text good at first, then it repeats itself or falls apart | New tokens get position 0 | Print the position of the first decode token: it is the prompt's length |
| Right with one token at a time, wrong for a prompt | No mask among the new tokens | Feed the prompt in one pass and in pieces, and compare |
| Edited text, old answer | The cache was not cut | Compare with a fresh cache |
| Out of memory after minutes, not at the start | The cache of long answers was not planned | Bytes per token × longest text × conversations |
| With and without a cache the last digits differ | Other order of additions with rounded numbers | Compare with a small tolerance |

### Harder exercises

1. Write `copy_cache(cache)` and produce two answers from one prompt: one starts with the best letter, one with the second best. Compare each with a run of its own.
2. In `my_head`, use `seen = len(store["K"])`. Which test notices it, and why do the one-word passes stay right? (Only a pass with several new words has a future to hide.)
3. Calculate the cache of your favourite open model from its `config.json`. If it has an entry `head_dim`, use that and not `hidden_size / num_attention_heads`.
4. Store the *queries* as well. What would you use them for? (Nothing. That is the point.)

### Interview questions

**What does a KV cache store, and why just that?** The key and the value of every token so far, for every layer and head. A new token's query needs exactly these from the old tokens. Old queries and results are never used again.

**Why is it correct?** Attention looks only backwards. So a token added at the end cannot change the keys and values of earlier tokens, in any layer. In a model that reads in both directions this would not hold.

**What does it cost?** Memory that grows with every token: 2 × layers × KV heads × head size × bytes. For Mistral 7B 131 kilobytes per token, 4.29 GB for its longest text. It must also be read in every pass.

**What is the complexity with and without it?** Tokens read for n new ones after a prompt of p: about n × p + n²/2 without, p + n − 1 with. Each new token still looks at all earlier ones, so its attention work grows with the length.

**A user edits the third message of a long chat. What can you reuse?** Everything before the first changed token. The rest must be read again, even where the words are the same.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Which two things of each old token does a KV cache keep, and why not the query?

<div slot="answer">

Its key and its value. A new token's query is compared with old keys and collects old values. Old queries were answered already, and nobody asks them again.

</div>
</recall-q>
<recall-q id="r2">

Why do old keys and values stay right when a token is added at the end?

<div slot="answer">

No token looks at later ones. So the new token cannot change the vector of an earlier one, and its key and value are computed from that vector.

</div>
</recall-q>
<recall-q id="r3">

A word in the middle of the text changes. What must happen to the cache?

<div slot="answer">

Keep the rows before the change, delete all rows from there on, and read the rest of the text again. Nothing in the cache notices the change by itself.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="raschka-kv-cache,hf-cache-explanation,hf-cache-strategies,pagedattention-paper"></res-list>
