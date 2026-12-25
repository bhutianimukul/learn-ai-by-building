---
id: 2-language-models/tokenization-bpe
title: Tokenization: build BPE
build: A byte-pair-encoding tokenizer, trained on your own text.
minutes: 20
moving: false
checked: 2026-12-25
review_after: 2027-06-23
needs: ["bytes-and-unicode", "next-token-prediction"]
widget: tokenization
sources:
  - Gage, A New Algorithm for Data Compression, C Users Journal | https://jacobfilipp.com/DrDobbs/articles/CUJ/1994/9402/gage/gage.htm | 1994-02
  - Sennrich, Haddow, Birch, Neural Machine Translation of Rare Words with Subword Units | https://arxiv.org/abs/1508.07909 | 2015-08-31
  - Radford et al., Language Models are Unsupervised Multitask Learners (GPT-2) | https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf | 2019
  - OpenAI, gpt-2 encoder.py | https://github.com/openai/gpt-2/blob/master/src/encoder.py | 2019-05-16
  - Karpathy, minbpe | https://github.com/karpathy/minbpe | 2024-04-22
  - Karpathy, Let's build the GPT Tokenizer | https://www.youtube.com/watch?v=zduSFxRajkE | 2024-02-20
  - OpenAI, tiktoken model.py and openai_public.py | https://github.com/openai/tiktoken/blob/main/tiktoken/model.py | 2026-08-17
  - OpenAI, Understanding and counting tokens | https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them | 2026-12
  - Anthropic, Token counting | https://platform.claude.com/docs/en/build-with-claude/token-counting | opened 2026-12-25
  - Anthropic, Models overview | https://platform.claude.com/docs/en/about-claude/models/overview | opened 2026-12-25
  - Meta, The Llama 3 Herd of Models | https://arxiv.org/abs/2407.21783 | 2024-07-31
  - Meta, llama4 tokenizer.py | https://github.com/meta-llama/llama-models/blob/main/models/llama4/tokenizer.py | 2025-06-02
  - Qwen, Qwen4 README-tokenizer | https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/README-tokenizer.md | 2026-12-03
  - DeepSeek, DeepSeek-V4.1-Flash model files | https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214 | 2026-12-12
  - Mistral, Mistral Large 4 model files | https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B | 2026-09-30
  - Gemma Team, Gemma 3 Technical Report | https://arxiv.org/abs/2503.19786 | 2025-03-25
  - Petrov et al., Language Model Tokenizers Introduce Unfairness Between Languages | https://arxiv.org/abs/2305.15425 | 2023-05-17
  - Arimbur, Ghosh, Sam, The Indic Token Tax in 2026 (preprint) | https://arxiv.org/abs/2611.13058 | 2026-11-09
  - Singh and Strouse, Tokenization counts | https://arxiv.org/abs/2402.14903 | 2024-02-22
  - Chen et al., Evaluating Large Language Models Trained on Code (Codex) | https://arxiv.org/abs/2107.03374 | 2021-07-07
  - Zhang, Cao, You, Counting Ability of Large Language Models and Impact of Tokenization | https://arxiv.org/abs/2410.19730 | 2024-10-25
  - Uzan and Pinter, CharBench | https://arxiv.org/abs/2508.02591 | 2025-08-04
  - Rumbelow and Watkins, SolidGoldMagikarp | https://www.lesswrong.com/posts/aPeJE8bSo6rAFoLqg/solidgoldmagikarp-plus-prompt-generation | 2023-02-05
  - Land and Bartolo, Fishing for Magikarp | https://arxiv.org/abs/2405.05417 | 2024-05-08
  - Kudo, Subword Regularization | https://arxiv.org/abs/1804.10959 | 2018-04-29
  - Xue et al., ByT5 | https://arxiv.org/abs/2105.13626 | 2021-05-28
  - Pagnoni et al., Byte Latent Transformer | https://arxiv.org/abs/2412.09871 | 2024-12-13
  - Hwang et al., H-Net: Dynamic Chunking | https://arxiv.org/abs/2507.07955 | 2025-07-10
  - Stanford CS336, Assignment 1 handout | https://github.com/stanford-cs336/assignment1-basics/blob/main/cs336_assignment1_basics.pdf | 2026-04-07
  - Hugging Face LLM Course, chapter 6 | https://huggingface.co/learn/llm-course/chapter6/1 | opened 2026-12-25
  - Sarvam AI, Sarvam-1 | https://www.sarvam.ai/blogs/sarvam-1 | 2024-10-24
---

A model never sees your text. It sees a list of numbers, and something has to turn one into the other. That something is the [[tokenizer]]. It decides what you pay, how much fits in the [[context window]], and why a model can write an essay but miscount the letters in a word. In this lesson you build one.

## Predict

<predict-q id="p-strawberry" kind="number" answer="3">

The tokenizer OpenAI published for GPT-4o cuts text into [[tokens|token]]. How many tokens does it make from the single word `strawberry`? Type a number.

<div slot="reveal">

**3 tokens:** `st` · `raw` · `berry`.

Now add one space in front. ` strawberry` is **1 token**.

So the same ten letters are three pieces or one piece, depending on a space. The pieces are not words, not syllables and not letters. By the end of this lesson you will know exactly what they are, because you will have written the program that chooses them. Try both in the box below.

</div>
</predict-q>

## Play

Type anything. Every row is computed from your text as you type.

<tok-play id="tok-text"></tok-play>

Three things to try before reading on:

1. Press **Load the real GPT tokenizer**, type `strawberry`, then add a space in front. Three tokens become one.
2. Press **Hindi**. Compare *characters* with *bytes*.
3. Type `banana bandana`, then drag **merges** from 0 to 10 on the "your text" row and watch the pieces grow.

Now watch the same thing slowly. This is the whole algorithm, one merge at a time, running on the text in the box above. Text with repeats, such as `banana bandana`, gives the most to watch.

<flow-player flow="bpe-merges" input-from="#tok-text" title="BPE, one merge at a time"></flow-player>

## The idea

A tokenizer has to solve a trade. Small pieces (single letters) can spell anything, but make text very long. Big pieces (whole words) keep text short, but the first new word breaks them. **Byte-pair encoding** (BPE) starts small and grows: begin with single bytes, then keep gluing together the pair that appears most often.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 210" role="img" aria-label="Text becomes bytes, bytes become token ids, and only the ids reach the model">
  <text x="14" y="34" font-size="22">"hi 🙂"</text>
  <path class="ink" d="M40 44 L40 68 M34 61 L40 69 L46 61"/>
  <text x="14" y="94" font-size="19">104 105 32 240 159 153 130</text>
  <text x="196" y="72" font-size="15" class="soft">bytes (UTF-8)</text>
  <path class="ink" d="M40 104 L40 128 M34 121 L40 129 L46 121"/>
  <text x="14" y="154" font-size="19">[ 3686, 26192 ]</text>
  <text x="150" y="150" font-size="15" class="soft">token ids</text>
  <path class="ink hl" d="M8 134 Q4 160 22 166 L128 166 Q142 160 138 136 Q132 128 20 130 Z"/>
  <text x="14" y="196" font-size="17">the model only ever sees this</text>
</svg>
</figure>

Here is every step on a string short enough to check by hand: `aaabdaaabac`, 11 characters.

**Start.** One id per byte. `a` is 97, `b` is 98, `c` is 99, `d` is 100.

```
a  a  a  b  d  a  a  a  b  a  c          11 tokens
```

**Count each neighbouring pair.**

<figure class="hand-note wide">
<svg viewBox="0 0 640 170" role="img" aria-label="Counting adjacent pairs in a a a b d a a a b a c: the pair a a appears four times, more than any other">
  <g font-size="26">
    <text x="20" y="46">a</text><text x="60" y="46">a</text><text x="100" y="46">a</text><text x="140" y="46">b</text><text x="180" y="46">d</text><text x="220" y="46">a</text><text x="260" y="46">a</text><text x="300" y="46">a</text><text x="340" y="46">b</text><text x="380" y="46">a</text><text x="420" y="46">c</text>
  </g>
  <path class="ink hl" d="M18 56 Q44 74 70 56 M58 60 Q84 80 110 60 M218 56 Q244 74 270 56 M258 60 Q284 80 310 60"/>
  <text x="20" y="112" font-size="20">(a,a) × 4</text>
  <path class="ink hl" d="M14 120 L104 120"/>
  <text x="140" y="112" font-size="20" class="soft">(a,b) × 2</text>
  <text x="250" y="112" font-size="20" class="soft">(b,d) (d,a) (b,a) (a,c) × 1</text>
  <text x="20" y="152" font-size="19">pairs overlap: "a a a" holds two (a,a)</text>
  <path class="ink" d="M470 40 Q520 30 540 60 M532 50 L541 62 L546 48"/>
  <text x="470" y="88" font-size="18">winner</text>
</svg>
</figure>

**Merge the winner.** `(a, a)` becomes a new token with the next free id, 256. Replace it everywhere, left to right:

```
[aa] a  b  d  [aa] a  b  a  c            9 tokens     merges: (97, 97) → 256
```

**Repeat.** Count again on the new list. `(256, a)` and `(a, b)` both appear twice; we take the first one we met.

```
[aaa] b  d  [aaa] b  a  c                7 tokens     (256, 97) → 257
[aaab] d  [aaab] a  c                    5 tokens     (257, 98) → 258
```

Three merges took 11 tokens down to 5, and the list of merges is the entire tokenizer. Nothing else is learned.

<predict-q id="p-vocab" kind="number" answer="259">

We started with 256 possible byte values and made 3 merges. How many different token ids exist now?

<div slot="reveal">

**259.** Ids 0 to 255 are the bytes, and 256, 257, 258 are the merges. A tokenizer's **vocabulary size** is always 256 plus the number of merges (plus a few special tokens, which come later). When you read that a model has "a vocabulary of about 200,000", it means about 200,000 merges were learned this way from a huge pile of text.

</div>
</predict-q>

The size matters because of what the model does with those ids.

<catch-up id="next-token-prediction">

In this lesson: with 259 token ids, the model's whole output at each step is 259 probabilities, one per id. It can only ever write pieces that are in the tokenizer's list.

</catch-up>

## Code along

Five steps. Each cell has a gap marked `____`. Fill it, press **Run**, and the check tells you what it saw. Your code from each step is carried into the next.

### Step 1: text becomes bytes

<catch-up id="bytes-and-unicode">

In this lesson: `"hi"` is 2 bytes, but `"न"` is 3 bytes and `"🙂"` is 4. The tokenizer starts from bytes, so every language and every emoji is already covered before it learns anything.

</catch-up>

<py-cell id="s1-bytes" title="Step 1 · to_bytes">
<script type="text/x-python" data-part="starter">
def to_bytes(text):
    # Turn text into a list of numbers from 0 to 255.
    return ____

print(to_bytes("hi"))
print(to_bytes("न"))
print(to_bytes("🙂"))
</script>
<script type="text/x-python" data-part="solution">
def to_bytes(text):
    # Turn text into a list of numbers from 0 to 255.
    return list(text.encode("utf-8"))

print(to_bytes("hi"))
print(to_bytes("न"))
print(to_bytes("🙂"))
</script>
<script type="text/x-python" data-part="check">
_got = to_bytes("hi")
assert not isinstance(_got, (bytes, bytearray)), "You returned a bytes object. That is nearly right: wrap it in list(...) so we get plain numbers we can change later."
assert _got == [104, 105], f'to_bytes("hi") should be [104, 105] (the byte for h, then the byte for i). You returned {_got!r}. Did you use text.encode("utf-8")?'
assert to_bytes("न") == [224, 164, 168], f'"न" is one character but three bytes in UTF-8: [224, 164, 168]. You returned {to_bytes("न")!r}. ord() gives one number per character, which is not what we want here.'
</script>
<div data-hint>Strings have a method that turns them into bytes: <code>text.encode("utf-8")</code>.</div>
<div data-hint>A bytes object already behaves like a sequence of numbers. <code>list(...)</code> around it gives a real list.</div>
</py-cell>

### Step 2: count the pairs

<py-cell id="s2-count" title="Step 2 · count_pairs" needs="s1-bytes">
<script type="text/x-python" data-part="starter">
def count_pairs(ids):
    counts = {}
    for pair in zip(ids, ids[1:]):      # (ids[0], ids[1]), (ids[1], ids[2]), ...
        counts[pair] = ____
    return counts

print(count_pairs(to_bytes("aaabdaaabac")))
</script>
<script type="text/x-python" data-part="solution">
def count_pairs(ids):
    counts = {}
    for pair in zip(ids, ids[1:]):      # (ids[0], ids[1]), (ids[1], ids[2]), ...
        counts[pair] = counts.get(pair, 0) + 1
    return counts

print(count_pairs(to_bytes("aaabdaaabac")))
</script>
<script type="text/x-python" data-part="check">
_got = count_pairs([97, 97, 97, 98])
assert isinstance(_got, dict), "count_pairs should return the counts dictionary."
assert _got.get((97, 97)) == 2, f"In [97, 97, 97, 98] the pair (97, 97) appears twice, because pairs overlap. You counted {_got.get((97, 97))!r}. Each time you see a pair, add 1 to what was already there."
assert _got == {(97, 97): 2, (97, 98): 1}, f"Expected {{(97, 97): 2, (97, 98): 1}}. You returned {_got!r}."
assert count_pairs([5]) == {}, "A list with one item has no pairs, so the result should be an empty dict."
</script>
<div data-hint>The first time you see a pair it is not in the dictionary yet. <code>counts.get(pair, 0)</code> gives 0 in that case instead of an error.</div>
<div data-hint>New count = old count + 1.</div>
</py-cell>

Your output should match the hand count above: `(97, 97)` four times.

### Step 3: merge one pair

<py-cell id="s3-merge" title="Step 3 · merge" needs="s1-bytes,s2-count">
<script type="text/x-python" data-part="starter">
def merge(ids, pair, new_id):
    out = []
    i = 0
    while i < len(ids):
        if i + 1 < len(ids) and (ids[i], ids[i + 1]) == pair:
            out.append(____)     # the pair becomes one token
            i += ____            # how many old tokens did we just use up?
        else:
            out.append(ids[i])
            i += 1
    return out

print(merge([97, 97, 97, 98], (97, 97), 256))
</script>
<script type="text/x-python" data-part="solution">
def merge(ids, pair, new_id):
    out = []
    i = 0
    while i < len(ids):
        if i + 1 < len(ids) and (ids[i], ids[i + 1]) == pair:
            out.append(new_id)   # the pair becomes one token
            i += 2               # how many old tokens did we just use up?
        else:
            out.append(ids[i])
            i += 1
    return out

print(merge([97, 97, 97, 98], (97, 97), 256))
</script>
<script type="text/x-python" data-part="check">
_got = merge([97, 97, 97, 98], (97, 97), 256)
assert _got != [256, 256, 98], "You got [256, 256, 98]. The middle 97 was used twice. After a merge, skip past BOTH old tokens: i += 2."
assert _got == [256, 97, 98], f"merge([97, 97, 97, 98], (97, 97), 256) should be [256, 97, 98]: the first two 97s merge, the third is left alone. You returned {_got!r}."
assert merge([1, 2, 3], (9, 9), 256) == [1, 2, 3], "If the pair never appears, the list should come back unchanged."
assert merge([1, 2, 1, 2], (1, 2), 300) == [300, 300], f"Every copy of the pair should be replaced. merge([1, 2, 1, 2], (1, 2), 300) should be [300, 300]. You returned {merge([1, 2, 1, 2], (1, 2), 300)!r}."
</script>
<div data-hint>What goes into <code>out</code> in place of the two old tokens? The function was given it as an argument.</div>
<div data-hint>We consumed <code>ids[i]</code> and <code>ids[i + 1]</code>. The next unread position is two further on.</div>
</py-cell>

### Step 4: the merge loop

This is the training loop of a tokenizer. Count, pick the winner, merge, remember it. You write the three lines that matter.

<py-cell id="s4-train" title="Step 4 · train" needs="s1-bytes,s2-count,s3-merge" trace>
<script type="text/x-python" data-part="starter">
def train(text, num_merges):
    ids = to_bytes(text)
    merges = {}                           # (left, right) -> new id
    for step in range(num_merges):
        counts = count_pairs(ids)
        pair = ____                       # the pair with the highest count
        new_id = ____                     # 256 for the first merge, then 257, ...
        ids = ____                        # replace that pair everywhere
        merges[pair] = new_id
    return merges

print(train("aaabdaaabac", 3))
</script>
<script type="text/x-python" data-part="solution">
def train(text, num_merges):
    ids = to_bytes(text)
    merges = {}                           # (left, right) -> new id
    for step in range(num_merges):
        counts = count_pairs(ids)
        pair = max(counts, key=counts.get)    # the pair with the highest count
        new_id = 256 + step                   # 256 for the first merge, then 257, ...
        ids = merge(ids, pair, new_id)        # replace that pair everywhere
        merges[pair] = new_id
    return merges

print(train("aaabdaaabac", 3))
</script>
<script type="text/x-python" data-part="check">
_got = train("aaabdaaabac", 3)
assert isinstance(_got, dict) and len(_got) > 0, "train should return the merges dictionary, with one entry per merge."
_first = next(iter(_got.items()))
assert _first[0] == (97, 97), f"The first merge should be (97, 97), the most frequent pair in 'aaabdaaabac'. Yours was {_first[0]!r}. max(counts) alone compares the pairs themselves; use max(counts, key=counts.get) to compare their counts."
assert _first[1] == 256, f"The first new id should be 256, because 0 to 255 already mean single bytes. Yours was {_first[1]!r}."
assert _got == {(97, 97): 256, (256, 97): 257, (257, 98): 258}, f"Expected {{(97, 97): 256, (256, 97): 257, (257, 98): 258}}. You returned {_got!r}. If only the first merge is right, check that ids is replaced by the merged list each time round."
</script>
<div data-hint><code>max(counts, key=counts.get)</code> returns the key whose value is largest.</div>
<div data-hint><code>step</code> is 0, 1, 2, … so the new id is <code>256 + step</code>.</div>
<div data-hint>You wrote the function that replaces a pair in step 3: <code>merge(ids, pair, new_id)</code>. Assign its result back to <code>ids</code>.</div>
</py-cell>

Press **Step through** on that cell to watch `ids` shrink and `merges` grow, line by line.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 150" role="img" aria-label="The merges dictionary is the whole tokenizer. It is the only thing training produces.">
  <text x="12" y="34" font-size="19">merges = {</text>
  <text x="30" y="60" font-size="19">(97, 97): 256,</text>
  <text x="30" y="84" font-size="19">(256, 97): 257, …}</text>
  <path class="ink hl" d="M6 12 Q-2 50 10 96 L230 98 Q246 60 236 14 Z"/>
  <text x="12" y="126" font-size="18">this dict IS the tokenizer.</text>
  <text x="12" y="146" font-size="16" class="soft">nothing else is learned.</text>
</svg>
</figure>

### Step 5: encode new text, and decode it back

Training is done once. After that, **encoding** replays the same merges, in the same order, on any new text. **Decoding** looks each id up and joins the bytes.

<py-cell id="s5-encode" title="Step 5 · encode and decode" needs="s1-bytes,s2-count,s3-merge,s4-train" saves="tokenizer">
<script type="text/x-python" data-part="starter">
def build_vocab(merges):
    vocab = {i: bytes([i]) for i in range(256)}      # id -> the bytes it stands for
    for (left, right), new_id in merges.items():
        vocab[new_id] = vocab[left] + vocab[right]
    return vocab

def encode(text, merges):
    ids = to_bytes(text)
    for pair, new_id in merges.items():              # dicts keep the order merges were learned
        ids = ____
    return ids

def decode(ids, vocab):
    data = b"".join(____ for i in ids)
    return data.decode("utf-8", errors="replace")

merges = train("aaabdaaabac", 3)
vocab = build_vocab(merges)
ids = encode("aaab aaab", merges)
print(ids)
print(decode(ids, vocab))
</script>
<script type="text/x-python" data-part="solution">
def build_vocab(merges):
    vocab = {i: bytes([i]) for i in range(256)}      # id -> the bytes it stands for
    for (left, right), new_id in merges.items():
        vocab[new_id] = vocab[left] + vocab[right]
    return vocab

def encode(text, merges):
    ids = to_bytes(text)
    for pair, new_id in merges.items():              # dicts keep the order merges were learned
        ids = merge(ids, pair, new_id)
    return ids

def decode(ids, vocab):
    data = b"".join(vocab[i] for i in ids)
    return data.decode("utf-8", errors="replace")

merges = train("aaabdaaabac", 3)
vocab = build_vocab(merges)
ids = encode("aaab aaab", merges)
print(ids)
print(decode(ids, vocab))
</script>
<script type="text/x-python" data-part="check">
_m = {(97, 97): 256, (256, 97): 257, (257, 98): 258}
_v = build_vocab(_m)
_ids = encode("aaab aaab", _m)
assert _ids == [258, 32, 258], f'encode("aaab aaab") should be [258, 32, 258]: one token for each "aaab" and 32 for the space. You returned {_ids!r}. Apply merge(ids, pair, new_id) for every learned pair and keep the result.'
assert decode([258, 100], _v) == "aaabd", f'decode([258, 100]) should be "aaabd". You returned {decode([258, 100], _v)!r}. Look each id up in vocab.'
for _t in ["hello", "नमस्ते", "🙂 ok", ""]:
    assert decode(encode(_t, _m), _v) == _t, f"decode(encode(x)) must give x back exactly. It failed for {_t!r}."
</script>
<div data-hint>Encoding uses the same <code>merge</code> function as training. The only difference is that the pairs are already chosen.</div>
<div data-hint><code>vocab[i]</code> is the bytes that id <code>i</code> stands for.</div>
</py-cell>

You now have a complete tokenizer: `train`, `encode`, `decode`. Run it on four kinds of text.

<py-cell id="s6-compare" title="Your tokenizer on English, Hindi, code and emoji" needs="s1-bytes,s2-count,s3-merge,s4-train,s5-encode">
<script type="text/x-python" data-part="starter">
corpus = ("the cat sat on the mat. the dog sat on the log. "
          "the cat and the dog sat on the mat and the log. ") * 20
merges = train(corpus, 60)            # try 0, 10, 60, 150
vocab = build_vocab(merges)

samples = {
    "english": "the cat sat on the log",
    "hindi":   "बिल्ली चटाई पर बैठी",
    "code":    "for i in range(10):\n    print(i)",
    "emoji":   "🙂👍🏽👨‍👩‍👧",
}
print(f"{'kind':8} {'chars':>5} {'bytes':>5} {'tokens':>6}")
for kind, text in samples.items():
    ids = encode(text, merges)
    print(f"{kind:8} {len(text):5} {len(to_bytes(text)):5} {len(ids):6}   " + " | ".join(vocab[i].decode('utf-8', errors='replace') for i in ids[:8]))
</script>
</py-cell>

English: 22 characters, 4 tokens. Hindi: 19 characters, 51 tokens. The tokenizer only learned from English, so everything else falls back to raw bytes. Change `samples` and `corpus` and run it again.

## Break it

<break-it id="b1">

**Experiment 1: a language it never saw.** Your tokenizer was trained on English sentences about cats. Now encode `नमस्ते` (six characters).

<predict-q id="b1-p" kind="number" answer="18">

How many tokens will it be?

</predict-q>

<py-cell id="b1-cell" needs="s1-bytes,s2-count,s3-merge,s4-train,s5-encode">
<script type="text/x-python" data-part="starter">
corpus = ("the cat sat on the mat. the dog sat on the log. ") * 20
merges = train(corpus, 60)
ids = encode("नमस्ते", merges)
print(len(ids), "tokens:", ids)

# Now train on some Hindi too and run again:
# merges = train(corpus + "नमस्ते दुनिया। नमस्ते भारत। " * 20, 60)
</script>
</py-cell>

<div slot="why">

**18 tokens for 6 characters.** Each Devanagari character is 3 bytes, and no merge learned from English ever matches those bytes, so every byte stays a token of its own. The text is never rejected, which is the point of starting from bytes. It just costs three times more than its length suggests.

Uncomment the last line and it drops sharply, because now the common byte triples were seen in training. Real tokenizers are trained on many languages, but not equally. A language with less training text gets fewer merges, so the same sentence costs more tokens, fills the context window sooner and leaves the model less to work with. This is like a cache: text that looks like the training data is a hit, and everything else takes the slow path. The comparison stops at correctness. A cache miss gives the same answer more slowly, while a tokenizer miss gives the model a harder input.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: cut the output short.** Models stop when they hit a token limit, wherever that falls. Decode only the first 4 of those 18 tokens, with strict decoding.

<predict-q id="b2-p" kind="choice">

What happens?

- It prints the first 4 characters, `नमस्`
- It prints the first character, `न`, and nothing else
- <span data-correct>It raises an error</span>
- It prints 4 question marks

</predict-q>

<py-cell id="b2-cell" needs="s1-bytes,s2-count,s3-merge,s4-train,s5-encode" expect-error>
<script type="text/x-python" data-part="starter">
merges = train("the cat sat on the mat. " * 20, 40)
vocab = build_vocab(merges)
ids = encode("नमस्ते", merges)

cut = ids[:4]
data = b"".join(vocab[i] for i in cut)
print(data)
print(data.decode("utf-8"))                     # strict
# print(data.decode("utf-8", errors="replace")) # forgiving: try this instead
</script>
</py-cell>

<div slot="why">

`UnicodeDecodeError: unexpected end of data`. Four tokens are four bytes: the three bytes of `न` and the first byte of `म`. One third of a character is not text.

**A token is not a character, and a token boundary is not a character boundary.** With `errors="replace"` you get `न�` instead of a crash. That `�` mark is what you see in a streaming chat interface when an emoji or a non-Latin character arrives split across two chunks. The fix in production code is to buffer bytes until they form a complete character before showing them.

</div>
</break-it>

<break-it id="b3">

**Experiment 3: one space.** Encode `the` and ` the` (with a space in front).

<predict-q id="b3-p" kind="choice">

Will the token ids for the letters `the` be the same in both?

- <span data-correct>Yes here, but the second has an extra token for the space</span>
- No, completely different ids
- Yes, identical lists

</predict-q>

<py-cell id="b3-cell" needs="s1-bytes,s2-count,s3-merge,s4-train,s5-encode">
<script type="text/x-python" data-part="starter">
corpus = ("the cat sat on the mat. the dog sat on the log. "
          "the cat and the dog sat on the mat and the log. ") * 20
merges = train(corpus, 60)
vocab = build_vocab(merges)

for text in ["the", " the", "the cat", " the cat"]:
    ids = encode(text, merges)
    print(repr(text).ljust(12), ids, [vocab[i] for i in ids])
</script>
</py-cell>

<div slot="why">

In your tokenizer `the` is `[257]` and ` the` is `[32, 257]`. But look at `the cat`: it starts with `258`, which is `the ` with the space *after*. Whether a space joins the word before it, the word after it, or stands alone depends only on which pair was more frequent at the moment of that merge.

GPT's tokenizers handle spaces one particular way: text is first split so that a space sticks to the front of the following word. That is why ` strawberry` was one token and `strawberry` was three in the Predict question. A word at the very start of a prompt, or straight after a quote or a bracket, can therefore cost more tokens than the same word in the middle of a sentence. When you build prompts by joining strings, a stray or missing space changes the tokens the model sees.

</div>
</break-it>

## In real models

What you built is, in outline, what every current large model uses. The differences are in scale and in a few rules added around the merge loop. What lasts:

- **The tokenizer is a separate program, trained once, then frozen.** It is trained before the model and never changes afterwards, because every number the model learned is tied to a token id. A new tokenizer means a new model.
- **Each model family has its own.** The same sentence is a different number of tokens for GPT, Claude, Llama and Qwen. A count from one vendor's tokenizer says nothing reliable about another's.
- **Real tokenizers split the text first, then merge inside each piece.** GPT-2 introduced this so that `dog`, `dog.` and `dog!` would not become three unrelated tokens. The split rule is why a space sticks to the front of the next word. You build this in Go deeper.
- **Special tokens are added by hand, after training.** Markers such as "end of text" get ids above the merges. They are never produced by encoding ordinary text.

<right-now checked="2026-12-25">

**OpenAI.** The `tiktoken` library lists seven encodings. `o200k_base` (200,019 ids, counted from OpenAI's file) is mapped to GPT-4o, GPT-4.1, the o-series and the GPT-5 family. <claim-tag kind="documented"></claim-tag> The current flagship is GPT-6.3 Astra, and `tiktoken` has no entry for any GPT-6 model: asking for one raises an error. Which encoding GPT-6 uses has not been published. <claim-tag kind="not-public"></claim-tag> A third-party comparison found identical counts to GPT-5 on its test texts, so it is probably still `o200k_base`, unconfirmed. <claim-tag kind="inferred"></claim-tag> For exact counts OpenAI documents a free endpoint, `POST /v1/responses/input_tokens`. <claim-tag kind="documented"></claim-tag>

**Anthropic.** There is no official local tokenizer for current Claude models. The docs give a free endpoint, `POST /v1/messages/count_tokens`, and call its result "an estimate". <claim-tag kind="documented"></claim-tag> Claude 4.7 and later use a newer tokenizer: "The same input text produces approximately 30 percent more tokens than on earlier models." <claim-tag kind="documented"></claim-tag> Its algorithm and vocabulary size are not published. <claim-tag kind="not-public"></claim-tag> Do not count Claude tokens with `tiktoken`. <claim-tag kind="inferred"></claim-tag>

**Open models.** Every one checked uses BPE. Sizes are base vocabulary, before special tokens:

| Model | Tokenizer | Vocabulary |
|---|---|---|
| Llama 3 | BPE, loaded through tiktoken | 128,000 |
| Llama 4 | BPE, loaded through tiktoken | 200,000 |
| Qwen4 | BPE, loaded through tiktoken | 248,044 |
| DeepSeek-V4.1-Flash | byte-level BPE | 128,000 |
| Mistral Large 4 | BPE ("Tekken") | 204,800 |
| Gemma 3 | SentencePiece in BPE mode | 262,144 |

Google's Gemini docs name no algorithm. The Gemma 3 paper says Gemma 3 uses "the same tokenizer as Gemini 2.0".

**Rules of thumb, in each vendor's words.** OpenAI: "1 token is approximately 4 characters" and "three-quarters of a word". Anthropic, current models: "1M tokens is roughly 555k words", which is nearer half a word per token. The famous 0.75 is not a constant.

Sources: [tiktoken model table](https://github.com/openai/tiktoken/blob/main/tiktoken/model.py) · [OpenAI: counting tokens](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them) · [Anthropic: token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting) · [Anthropic: models overview](https://platform.claude.com/docs/en/about-claude/models/overview) · [Llama 3 paper](https://arxiv.org/abs/2407.21783) · [Llama 4 tokenizer code](https://github.com/meta-llama/llama-models/blob/main/models/llama4/tokenizer.py) · [Qwen4 tokenizer notes](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/README-tokenizer.md) · [DeepSeek-V4.1-Flash](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214) · [Mistral Large 4](https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B) · [Gemma 3 paper](https://arxiv.org/abs/2503.19786)

</right-now>

Two teams met the same fact, that the tokenizer sets the bill, and went opposite ways.

<wild-card id="sarvam-indic-tokenizer" ask></wild-card>

<wild-card id="anthropic-tokenizer-change"></wild-card>

**What to do with this as an engineer**

1. Count with the vendor's own counter for the exact model id you will call. Treat any other number as a rough guess.
2. Leave a margin when you budget a context window. Counts are estimates, and vendors add tokens of their own around your messages.
3. Re-measure cost and context fit whenever you change model, even within one vendor.
4. If your users write in Hindi, Tamil or any language other than English, measure tokens on their real text before you promise a price.

## Go deeper

### Why not just letters, or just words?

Both ends of the range have been tried. Seeing why they lose explains every choice a tokenizer makes.

| | Characters or bytes | Words | Subwords (BPE) |
|---|---|---|---|
| Vocabulary | tiny (256 for bytes) | huge, and never complete | chosen: 30,000 to 260,000 |
| Unknown input | impossible | constant (names, typos, new words) | impossible, if built on bytes |
| Sequence length | long: about 4 to 5 times more steps for English | short | short for common text, long for rare text |
| What the model must learn | spelling, then words, then meaning | meaning only | mostly meaning, some spelling |

Length is the cost that decides it. A model does work for every token, and attention compares every token with every other one, so text that is 4 times longer costs far more than 4 times as much. BPE spends its vocabulary where the data is: common strings become one token, and rare strings stay spelled out in pieces.

### Where BPE came from

Byte-pair encoding began as file compression. Philip Gage described it in the *C Users Journal* in February 1994: find "the most frequently occurring pairs of adjacent bytes in the data" and replace them "with a byte that was not in the original data", repeating until nothing is left to gain ([Gage 1994](https://jacobfilipp.com/DrDobbs/articles/CUJ/1994/9402/gage/gage.htm)). His version could only make as many merges as there were unused byte values. A tokenizer has no such limit, because it invents new ids above 255.

In 2015 Sennrich, Haddow and Birch adapted it for machine translation: "Instead of merging frequent pairs of bytes, we merge characters or character sequences" ([arXiv 1508.07909](https://arxiv.org/abs/1508.07909), accepted at ACL 2016). What they showed is narrower than its fame suggests. It was tested on translation, for two language pairs, and improved over a dictionary baseline by 1.1 and 1.3 BLEU (a translation quality score). It worked on characters inside words that were already split, and never merged across a word boundary. It said nothing about language models.

GPT-2 made the version you built: BPE on raw bytes. "A byte-level version of BPE only requires a base vocabulary of size 256", and "the vocabulary is expanded to 50,257" ([GPT-2 paper](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf)). OpenAI's published files show where that number comes from: 256 bytes, exactly 50,000 merges, and one special token, `<|endoftext|>`, with id 50256.

Optional viewing: Karpathy builds the same tokenizer in ["Let's build the GPT Tokenizer"](https://www.youtube.com/watch?v=zduSFxRajkE) (20 Feb 2024). The matching chapters are [the algorithm walkthrough at 23:50](https://www.youtube.com/watch?v=zduSFxRajkE&t=1430s), [counting pairs at 28:35](https://www.youtube.com/watch?v=zduSFxRajkE&t=1715s), [merging at 30:36](https://www.youtube.com/watch?v=zduSFxRajkE&t=1836s), [the training loop at 34:58](https://www.youtube.com/watch?v=zduSFxRajkE&t=2098s), [decoding at 42:47](https://www.youtube.com/watch?v=zduSFxRajkE&t=2567s) and [encoding at 48:21](https://www.youtube.com/watch?v=zduSFxRajkE&t=2901s). His functions are named `get_stats` and `merge`; ours are `count_pairs` and `merge`.

### The arithmetic of one merge

Take the first merge in `aaabdaaabac` again, slowly, because it hides a trap.

1. We counted `(a, a)` **4** times.
2. So you might expect the list to shrink by 4. It shrank by **2**: 11 tokens became 9.
3. The reason is overlap. In `a a a` there are two `(a, a)` pairs, but they share the middle `a`. Once the first two are merged, the middle one is used up.
4. So a pair's count is an upper limit on what a merge saves, not the exact saving. For pairs of two different tokens, such as `(a, b)`, the count is exact, because they cannot overlap themselves.

BPE is **greedy**: at each step it takes the pair that looks best right now and never reconsiders. It is not guaranteed to find the shortest possible encoding of the text. It is used because it is simple, fast and good enough.

### The split-first rule

Train your tokenizer on enough English and it will learn tokens such as `. T` or `, a` that straddle two words. They are frequent, so BPE merges them, but they are useless as units of meaning. GPT-2 described the same problem: "We observed BPE including many versions of common words like dog since they occur in many variations such as dog. dog! dog?" Its fix: "we prevent BPE from merging across character categories", with "an exception for spaces".

In practice the text is first cut into chunks by a regular expression, and merges only happen inside a chunk. GPT-2's pattern, from OpenAI's `encoder.py`:

```
's|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+
```

Read ` ?\p{L}+` as "an optional space, then letters". That optional leading space is the whole reason ` strawberry` and `strawberry` differ. The newer encodings add one more rule that matters: digits are cut into groups of at most three (`\p{N}{1,3}`), so `1234567` is always `123`, `456`, `7`.

Build it. Pyodide's `re` has no `\p{L}`, so this uses a simpler pattern with the same shape.

<py-cell id="d1-presplit" title="Exercise · merges that never cross a word boundary" uses="tokenizer">
<script type="text/x-python" data-part="starter">
import re

SPLIT = r" ?\w+| ?[^\w\s]+|\s+"      # optional space + word, or optional space + punctuation, or spaces

def train_presplit(text, num_merges):
    chunks = [to_bytes(c) for c in re.findall(SPLIT, text)]
    merges = {}
    for step in range(num_merges):
        counts = {}
        for ids in chunks:                       # add up pair counts over all chunks
            for pair, n in count_pairs(ids).items():
                counts[pair] = counts.get(pair, 0) + n
        if not counts:
            break
        pair = max(counts, key=counts.get)
        new_id = 256 + step
        chunks = [____ for ids in chunks]        # merge inside every chunk, never across
        merges[pair] = new_id
    return merges

text = "dog. dog! dog? dog. dog!"
print(re.findall(SPLIT, text))
for name, fn in [("plain   ", train), ("presplit", train_presplit)]:
    m = fn(text, 6)
    print(name, [build_vocab(m)[i] for i in m.values()])
</script>
<script type="text/x-python" data-part="solution">
import re

SPLIT = r" ?\w+| ?[^\w\s]+|\s+"      # optional space + word, or optional space + punctuation, or spaces

def train_presplit(text, num_merges):
    chunks = [to_bytes(c) for c in re.findall(SPLIT, text)]
    merges = {}
    for step in range(num_merges):
        counts = {}
        for ids in chunks:                       # add up pair counts over all chunks
            for pair, n in count_pairs(ids).items():
                counts[pair] = counts.get(pair, 0) + n
        if not counts:
            break
        pair = max(counts, key=counts.get)
        new_id = 256 + step
        chunks = [merge(ids, pair, new_id) for ids in chunks]   # merge inside every chunk, never across
        merges[pair] = new_id
    return merges

text = "dog. dog! dog? dog. dog!"
print(re.findall(SPLIT, text))
for name, fn in [("plain   ", train), ("presplit", train_presplit)]:
    m = fn(text, 6)
    print(name, [build_vocab(m)[i] for i in m.values()])
</script>
<script type="text/x-python" data-part="check">
_m = train_presplit("dog. dog! dog? dog. dog!", 6)
_v = build_vocab(_m)
_new = [_v[i] for i in _m.values()]
assert _new[:2] == [b"do", b"dog"], f"The first two merges should build 'do' and then 'dog'. You got {_new[:2]!r}. Is each chunk replaced by merge(ids, pair, new_id)?"
assert b" dog" in _new, f"The space should join the front of the word, giving b' dog'. Your new tokens: {_new!r}."
assert all(not (any(c in t for c in b".!?") and any(c in t for c in b"dog")) for t in _new), f"A token mixes letters and punctuation, so a merge crossed a chunk boundary. Your new tokens: {_new!r}."
assert len(_new) == 3, f"After 'do', 'dog' and ' dog' there is no pair left inside any chunk, so training should stop at 3 merges. You made {len(_new)}."
</script>
<div data-hint>Each chunk is a separate list of ids. Apply <code>merge(ids, pair, new_id)</code> to each one.</div>
</py-cell>

The plain trainer goes on to learn `. dog` and `. dog!`. The split-first trainer stops at three clean tokens. Note that it stops early by itself: once no pair repeats inside any chunk, there is nothing left to learn from this text.

### Special tokens

A model needs markers that ordinary text can never produce: end of document, start of a chat turn, a tool call. These are **special tokens**. They are given ids by hand, above the merges, and the encoder inserts them only when asked. In GPT-2 the only one is `<|endoftext|>` at id 50256. The newer `o200k_base` has `<|endoftext|>` at 199999 and `<|endofprompt|>` at 200018, which is why its size is 200,019 while it holds 199,998 ordinary tokens.

The design rule: **text from a user must never be allowed to turn into a special token.** If someone types the eleven characters `<|endoftext|>` into your app and your encoder maps them to id 50256, that user has just written a control instruction. It is the same class of bug as SQL injection: data crossing into the control channel. Encode untrusted text with special-token matching off, so that the string becomes ordinary tokens for `<`, `|`, `endoftext` and so on. The lesson on chat templates in module 5 returns to this.

### Choosing the vocabulary size

The number of merges is the one setting of BPE. Sennrich et al. said so directly: the number of merge operations "is the only hyperparameter of the algorithm". Raising it trades three things.

- **Shorter sequences.** More merges, fewer tokens per document, so more text fits in the window and each request costs less computation.
- **A bigger table inside the model.** The model stores one vector per token id, and produces one score per token id for every prediction. With 200,000 ids and vectors of length 4,096, that table alone is about 800 million numbers.
- **Rarer tokens.** The 190,000th merge is a string that seldom appears. The model sees it too rarely to learn it well.

The last point has a famous failure. In 2023 Rumbelow and Watkins found tokens in GPT-2 and GPT-3, such as ` SolidGoldMagikarp`, that the models could not repeat back. Their hypothesis: these were tokens "which had very little involvement in training" ([LessWrong, 5 Feb 2023](https://www.lesswrong.com/posts/aPeJE8bSo6rAFoLqg/solidgoldmagikarp-plus-prompt-generation)). A later peer-reviewed study confirmed the pattern across models: tokens "present in the tokenizer vocabulary but that are nearly or entirely absent during model training" ([Land and Bartolo, EMNLP 2024](https://arxiv.org/abs/2405.05417)). It happens because the tokenizer and the model are trained separately, sometimes on different data.

Shipped vocabularies have grown over time: 50,257 (GPT-2), 100,277 (`cl100k_base`), 200,019 (`o200k_base`), and 128,000 to 262,144 in the 2026 open models listed above.

### Training it fast

Your `train` rescans the whole list for every merge. With N tokens and M merges that is about N × M steps. For a real corpus (billions of bytes, 200,000 merges) it would never finish. Three standard ideas make it practical. Stanford's CS336 assignment has you build an optimised trainer and notes that the original paper's algorithm "contains an inefficient implementation" ([handout, Spring 2026](https://github.com/stanford-cs336/assignment1-basics/blob/main/cs336_assignment1_basics.pdf)).

1. **Count chunks, not text.** After the split-first step, the corpus is a table of distinct chunks with a frequency each. ` the` may appear ten million times, but it is one row. Pairs are counted once per row and multiplied by the frequency.
2. **Update counts instead of recounting.** A merge of `(x, y)` only changes pairs that touch an `x y`. Subtract the pairs that disappeared and add the ones that appeared. Everything else is untouched.
3. **Keep the pairs in a priority queue** so that finding the maximum does not scan every pair.

This is the same move as replacing a full table scan with an index that you maintain on every write.

### Encoding it fast

Your `encode` replays every merge in order, so its cost grows with the number of merges even for a five-letter word. The usual method works from the text instead: look at the pairs actually present, and merge the one that was learned earliest.

<py-cell id="d2-fast" title="Exercise · encode by earliest merge" uses="tokenizer">
<script type="text/x-python" data-part="starter">
def encode_fast(text, merges):
    ids = to_bytes(text)
    while len(ids) >= 2:
        pairs = set(zip(ids, ids[1:]))
        # Of the pairs present, pick the one with the LOWEST new id (learned first).
        # A pair that was never learned must lose to every pair that was.
        pair = min(pairs, key=lambda p: merges.get(p, ____))
        if pair not in merges:
            break                       # nothing here was ever merged
        ids = merge(ids, pair, merges[pair])
    return ids

corpus = "the cat sat on the mat. the dog sat on the log. " * 20
merges = train(corpus, 60)
print(encode_fast("the cat sat", merges))
print(encode("the cat sat", merges))
</script>
<script type="text/x-python" data-part="solution">
def encode_fast(text, merges):
    ids = to_bytes(text)
    while len(ids) >= 2:
        pairs = set(zip(ids, ids[1:]))
        # Of the pairs present, pick the one with the LOWEST new id (learned first).
        # A pair that was never learned must lose to every pair that was.
        pair = min(pairs, key=lambda p: merges.get(p, float("inf")))
        if pair not in merges:
            break                       # nothing here was ever merged
        ids = merge(ids, pair, merges[pair])
    return ids

corpus = "the cat sat on the mat. the dog sat on the log. " * 20
merges = train(corpus, 60)
print(encode_fast("the cat sat", merges))
print(encode("the cat sat", merges))
</script>
<script type="text/x-python" data-part="check">
_m = train("the cat sat on the mat. the dog sat on the log. " * 20, 60)
for _t in ["the cat sat", "log dog", "नमस्ते", "a", ""]:
    assert encode_fast(_t, _m) == encode(_t, _m), f"encode_fast and encode disagree on {_t!r}: {encode_fast(_t, _m)} against {encode(_t, _m)}. An unlearned pair needs a rank higher than any real id, such as float('inf')."
</script>
<div data-hint>What number is larger than every possible token id? Python has <code>float("inf")</code>.</div>
</py-cell>

Why must it be the earliest merge and not the most frequent pair in this text? Because later merges are built from earlier ones. `(256, 97) → 257` can only match after `(97, 97) → 256` has been applied. The order the merges were learned in is part of the tokenizer.

### What tokenization does and does not explain

Many odd model behaviours are blamed on tokenization. Some of that is measured, and some is only repeated.

**Languages other than English cost more. Measured.** Petrov and others (NeurIPS 2023) compared the same sentences across languages on the GPT-4 tokenizer of the time: "about 1.6 times more tokens to encode the same text in Italian as it does in English, 2.6 times for Bulgarian and 3 times for Arabic", and up to 15 times for Shan ([arXiv 2305.15425](https://arxiv.org/abs/2305.15425)). Those are 2023 numbers on `cl100k_base`. A November 2026 preprint, not yet peer reviewed, measures Indian languages on GPT-4o's tokenizer: 1.57 times English for Hindi and 5.01 times for Odia ([arXiv 2611.13058](https://arxiv.org/abs/2611.13058)). You saw the mechanism in Break it.

**Arithmetic depends on how digits are cut. Measured, on older models.** Singh and Strouse tested GPT-3.5 and GPT-4 in 2023. Those tokenizers group digits from the left, so `1234567` becomes `123 456 7`, while place value runs from the right. Forcing right-to-left groups by writing commas (`1,234,567`) raised accuracy on their arithmetic test from 75.6% to 84.4% ([arXiv 2402.14903](https://arxiv.org/abs/2402.14903)). The authors add that larger models are better at overriding the effect.

**Code got its own tokens. Documented.** Indentation is runs of spaces. For Codex, OpenAI added 24 tokens for runs of 2 to 25 spaces, which let it "represent code using approximately 30% fewer tokens" ([Codex paper, 2021](https://arxiv.org/abs/2107.03374)).

**Counting the r's in "strawberry". Mixed evidence.** The model never sees letters, only ids such as 302, 1618, 19772, so it has to learn spelling indirectly. That is a plausible cause, and it is usually stated as fact. The research is less tidy. One study found counting accuracy changes when the same word is tokenized differently ([Zhang et al., 2024](https://arxiv.org/abs/2410.19730)). A larger benchmark found that for *counting*, tokenization is only "weakly correlated with correctness" and that word length and the true count matter more, while for *where a letter sits in a word*, longer tokens clearly hurt ([CharBench, AAAI-26](https://arxiv.org/abs/2508.02591)). No model vendor has published a statement attributing the error to tokenization. Say "tokenization makes it harder", not "tokenization is why".

### Other ways to cut text

You will meet three more names. They get their own lesson next; here is enough to place them.

- **WordPiece** (BERT) also merges upward, but scores a pair by how much more often it appears together than its parts would suggest: its frequency divided by the product of the two parts' frequencies. Hugging Face notes that Google never released the training code, so public versions are a best reconstruction ([LLM course, chapter 6](https://huggingface.co/learn/llm-course/chapter6/6)).
- **Unigram** runs the other way: start with a very large vocabulary and remove tokens until it is the size you want ([Kudo 2018](https://arxiv.org/abs/1804.10959)).
- **SentencePiece** is a library, not an algorithm. It can train BPE or Unigram. Gemma 3 uses its BPE mode.

And the question people keep asking: can we delete the tokenizer and let the model read bytes? Research says increasingly yes. ByT5 ran a transformer on raw bytes in 2021. Meta's Byte Latent Transformer (2024) groups bytes into patches of varying size and reports that it "matches tokenization-based LLM performance at scale". H-Net (2025) learns where to cut. Practice says not yet: as of December 2026, every released model whose files were opened for this lesson ships a BPE vocabulary. Solidity: single papers and research weights, nothing in a production model.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| `�` in output, or `UnicodeDecodeError` | Decoding a slice of tokens that cuts a character | Decode bytes with `errors="replace"`, and in streams buffer until the bytes form whole characters |
| `decode(encode(x)) != x` | Merges applied in the wrong order, or the vocabulary built before all merges existed | Assert the round trip on Hindi, emoji and the empty string in a test |
| Token count is far from the bill | Counting with another model's tokenizer, or forgetting the tokens the vendor adds around messages | Compare against the `usage` field of a real response |
| Model output starts with an odd space or lacks one | Prompt assembled without thinking about where the space goes | Print the token pieces of the exact string you send |
| Request rejected for length although "it is only 3,000 words" | Words are not tokens, and non-English or code runs far above 1.3 tokens per word | Count, do not estimate |
| Cost rose after a model upgrade with the same prompts | The new model has a different tokenizer | Re-count your real traffic on the new model id before switching |
| Model emits nonsense for one specific rare string | An under-trained token | Look at how the string tokenizes; rephrase so it splits differently |
| Training a tokenizer takes hours | Recounting all pairs on every merge | Count over unique chunks and update counts incrementally |

### In production

- **Budget in tokens, display in characters.** Limits and bills are in tokens. Users think in characters and words. Convert at the edge, with the vendor's counter.
- **Truncate on token boundaries, then repair.** Cutting a prompt to fit means cutting the token list, which can split a character. Decode with replacement and drop a trailing `�`.
- **Prefix caches are keyed on tokens.** Prompt caching (module 7) matches a prefix of token ids. Changing one early character, even a space, changes the tokens after it and misses the cache.
- **A tokenizer change is a breaking change.** Vocabulary size is baked into the model's first and last layers. You cannot swap tokenizers on a trained model, and a vendor's new tokenizer means every stored token count is stale.

### Harder exercises

1. Add `if counts[pair] < 2: break` to `train`. Why is merging a pair that appears once pointless, and what would it do to a vocabulary trained on a small file?
2. Give `encode` a `special` argument: a dictionary such as `{"<|end|>": 1000}`. Split the text on those strings first, encode the pieces normally and insert the special ids between them. Then add an `allow_special=False` default under which the same string is encoded as ordinary bytes.
3. Change the tie-break in `train` from "first seen" to "smallest pair". Train both on the same text and count how many merges differ. Then encode with one and decode with the other. What does this tell you about sharing a tokenizer by description instead of by file?
4. Rewrite `train` to count over unique chunks with frequencies, as in "Training it fast", and time both versions on 200 KB of text.
5. Train on English with 200 merges, then measure bytes per token on English, Hindi and Python source. Add 50 KB of Hindi to the training text and measure again. How much did English get worse?

### Interview questions

**Why do language models use subword tokens instead of words or characters?**
Words give short sequences but an open, unbounded vocabulary and unknown-word failures. Characters or bytes give a closed vocabulary but sequences several times longer, and cost grows faster than length. Subwords let frequent strings be one token and rare strings be spelled out, which bounds the vocabulary and keeps common text short.

**Walk me through BPE training.**
Start with the text as bytes, so 256 base tokens. Repeat: count adjacent pairs, take the most frequent, assign it a new id, replace every occurrence, record the merge. Stop at the target vocabulary size. The ordered merge list is the tokenizer. Mention the split-first step and that the vocabulary size equals 256 plus merges plus special tokens.

**Why can a byte-level BPE tokenizer never produce an unknown token?**
Any string is a sequence of UTF-8 bytes and all 256 byte values are in the base vocabulary. In the worst case nothing merges and the text is one token per byte.

**A prompt costs 30% more after we switched models at the same vendor. What would you check first?**
The tokenizer. Different models can have different tokenizers, so the same text is a different number of tokens. Re-count real traffic with the vendor's counter for the new model id, and re-check context-window fit and any cached-prefix assumptions.

**What are the trade-offs of a larger vocabulary?**
Shorter sequences and more text per context window, against a larger embedding and output layer and more rarely seen tokens that the model learns poorly, including under-trained "glitch" tokens.

**Why does ` hello` tokenize differently from `hello`?**
Because the pre-split rule attaches a leading space to the following word, so a word in the middle of a sentence and the same word at the start of a string are different byte sequences, and they met different merges.

**How would you stop a user from injecting a special token?**
Encode user-supplied text with special-token recognition disabled so the literal characters become ordinary tokens, and add special tokens only in code that builds the prompt structure.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="most frequent adjacent pair">

In one sentence: what does a single BPE training step do?

<div slot="answer">

It counts every adjacent pair of tokens, takes the most frequent pair, and replaces it everywhere with one new token id. The pair and its new id are recorded in the merges table.

</div>
</recall-q>
<recall-q id="r2" answer="1256">

A byte-level BPE tokenizer was trained with 1,000 merges and has no special tokens. What is its vocabulary size, and why can it never meet an "unknown" character?

<div slot="answer">

1,256: the 256 byte values plus one id per merge. Any text is a sequence of bytes, and every byte already has an id, so the worst case is one token per byte. Nothing is ever out of vocabulary.

</div>
</recall-q>
<recall-q id="r3">

A user's streamed reply shows `�` where an emoji should be. What happened, and what is the fix?

<div slot="answer">

The emoji is several bytes and was split across tokens. The stream was cut, or a chunk was decoded, between those tokens, so the bytes on hand were an incomplete character. Buffer the bytes and decode only complete characters.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-gpt-tokenizer-video,karpathy-minbpe,sennrich-bpe-2016,gpt2-paper,hf-llm-course-tokenizers,cs336-assignment1,tiktokenizer,openai-tokenizer-tool,tiktoken-repo,openai-cookbook-count-tokens,anthropic-token-counting,petrov-tokenizer-unfairness,blt-paper"></res-list>
