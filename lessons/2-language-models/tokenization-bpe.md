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
  - Anthropic, Models overview | https://platform.claude.com/docs/en/models/overview | opened 2026-12-25
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-25
  - OpenAI, Models | https://developers.openai.com/api/docs/models | opened 2026-12-25
  - OpenAI, tiktoken issue 608, Update for gpt-6 models | https://github.com/openai/tiktoken/issues/608 | 2026-09-24
  - Meta, The Llama 3 Herd of Models | https://arxiv.org/abs/2407.21783 | 2024-07-31
  - Meta, llama4 tokenizer.py | https://github.com/meta-llama/llama-models/blob/main/models/llama4/tokenizer.py | 2025-06-02
  - Qwen, Qwen4 README-tokenizer | https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/README-tokenizer.md | 2026-12-03
  - DeepSeek, DeepSeek-V4.1-Flash model files | https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214 | 2026-12-14
  - Mistral, Mistral Large 4 model files | https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B | 2026-10-29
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
  - Hwang, Wang, Gu, Dynamic Chunking for End-to-End Hierarchical Sequence Modeling (H-Net) | https://arxiv.org/abs/2507.07955 | 2025-07-10
  - Stanford CS336, Assignment 1 handout | https://github.com/stanford-cs336/assignment1-basics/blob/main/cs336_assignment1_basics.pdf | 2026-04-07
  - Hugging Face LLM Course, chapter 6 | https://huggingface.co/learn/llm-course/chapter6/1 | opened 2026-12-25
  - Sarvam AI, Sarvam-1 | https://www.sarvam.ai/blogs/sarvam-1 | 2024-10-24
---

A model never sees your text. It sees a list of numbers, and something has to turn one into the other. That something is the [[tokenizer]]. It decides what you pay, how much fits in the [[context window]], and it is one reason a model can write an essay but miscount the letters in a word. In this lesson you build one, in about 40 lines of Python.

## Predict

<predict-q id="p-strawberry" kind="number" answer="3">

The tokenizer OpenAI published for GPT-4o cuts text into [[tokens|token]]. How many tokens does it make from the single word `strawberry`? Type a number.

<div slot="reveal">

**3 tokens:** `st` · `raw` · `berry`.

Now put one space in front: ` strawberry`. That is **1 token**.

So the same ten letters are three pieces or one piece, depending on a space. The pieces are not words, not syllables and not letters. By the end of this lesson you will know what they are, because you will have written the program that chooses them. Try both in the box below.

</div>
</predict-q>

## Play

Type anything. Every row is computed from your text as you type.

<tok-play id="tok-text"></tok-play>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 170" role="img" aria-label="A common mistake, crossed out: one token is one word. The right version: one token is a chunk of bytes that came up often.">
  <text x="12" y="36" font-size="22">1 token = 1 word</text>
  <path class="ink no" d="M6 31 L186 25"/>
  <text x="200" y="36" font-size="17" class="soft">no</text>
  <path class="ink" d="M40 52 L40 80 M33 72 L40 82 L47 72"/>
  <text x="12" y="112" font-size="22">1 token = a chunk of bytes</text>
  <text x="12" y="140" font-size="22">that came up often</text>
  <path class="ink hl" d="M10 149 Q100 156 196 148"/>
</svg>
</figure>

Three things to try before reading on:

1. Press **Load the real GPT tokenizer**. Type `strawberry`, then put a space in front of it. Three tokens become one.
2. Press **Hindi**. Compare the **Characters** row with the **Bytes (UTF-8)** row: the same text is far more bytes than characters.
3. Type `banana bandana`. In the **Your text, your BPE** row, drag **merges** up from 0, one step at a time. The pieces grow, then stop after 3 merges, because no pair of pieces repeats any more.

Now watch the same thing slowly. The player below runs the whole algorithm on the text in the box above, one merge at a time. Press play, or step with the arrow buttons. It stops once to ask you a question. Text with repeats, such as `banana bandana`, gives the most to watch.

<flow-player flow="bpe-merges" input-from="#tok-text" title="BPE, one merge at a time"></flow-player>

## The idea

A tokenizer has to solve a trade. Small pieces (single letters) can spell anything, but make text very long. Big pieces (whole words) keep text short, but the first new word breaks them. **[[Byte-pair encoding|bpe]]** (BPE) starts small and grows. Begin with single bytes, the numbers 0 to 255 that a computer stores text as. Then keep gluing together the pair that appears most often.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 232" role="img" aria-label="Text becomes bytes, bytes become token ids, and only the ids reach the model">
  <text x="14" y="30" font-size="22">"hi 🙂"</text>
  <text x="150" y="30" font-size="16" class="soft">text</text>
  <path class="ink" d="M40 42 L40 64 M33 56 L40 66 L47 56"/>
  <text x="14" y="92" font-size="19">104 105 32 240 159 153 130</text>
  <text x="14" y="114" font-size="16" class="soft">7 bytes</text>
  <path class="ink" d="M40 124 L40 146 M33 138 L40 148 L47 138"/>
  <text x="18" y="176" font-size="21">3686, 26192</text>
  <path class="ink hl" d="M10 156 Q6 184 20 188 L142 187 Q154 172 146 156 Q84 150 10 156 Z"/>
  <text x="166" y="176" font-size="16" class="soft">2 token ids</text>
  <text x="14" y="220" font-size="18">the model only sees the ids</text>
</svg>
</figure>

Here is every step on a string short enough to check by hand: `aaabdaaabac`, 11 characters.

**Start.** One [[token id]] per byte. `a` is 97, `b` is 98, `c` is 99, `d` is 100.

```
a  a  a  b  d  a  a  a  b  a  c          11 tokens
```

**Count each neighbouring pair.**

<figure class="hand-note">
<svg viewBox="0 0 440 196" role="img" aria-label="Counting neighbouring pairs in a a a b d a a a b a c. The pair a a appears four times, more than any other pair, so it is merged first.">
  <g font-size="27">
    <text x="20" y="38">a</text><text x="56" y="38">a</text><text x="92" y="38">a</text><text x="128" y="38">b</text><text x="164" y="38">d</text><text x="200" y="38">a</text><text x="236" y="38">a</text><text x="272" y="38">a</text><text x="308" y="38">b</text><text x="344" y="38">a</text><text x="380" y="38">c</text>
  </g>
  <path class="ink hl" d="M27 48 Q45 64 63 48 M63 54 Q81 74 99 54 M207 48 Q225 64 243 48 M243 54 Q261 74 279 54"/>
  <g font-size="15" class="soft" text-anchor="middle">
    <text x="45" y="84" class="soft">1</text><text x="81" y="92" class="soft">2</text><text x="225" y="84" class="soft">3</text><text x="261" y="92" class="soft">4</text>
  </g>
  <text x="20" y="136" font-size="23">(a,a) × 4</text>
  <path class="ink hl" d="M12 116 Q6 140 20 146 L122 146 Q134 132 126 114 Q70 108 12 116 Z"/>
  <text x="160" y="136" font-size="20" class="soft">(a,b) × 2</text>
  <text x="280" y="136" font-size="20" class="soft">the rest × 1</text>
  <path class="ink" d="M40 172 L40 154 M33 161 L40 151 L47 161"/>
  <text x="58" y="182" font-size="19">most common, so it is merged first</text>
</svg>
</figure>

<predict-q id="p-shrink" kind="number" answer="9">

`(a, a)` was counted 4 times. Replace it with one new token everywhere you can, reading left to right. The list had 11 tokens. How many does it have now?

<div slot="reveal">

**9**, not 7. The four pairs overlap: in `a a a` the middle `a` belongs to two pairs, but it can only be used once. So each `a a a` gives one merge, and the list shrinks by 2.

</div>
</predict-q>

**Merge the winner.** `(a, a)` becomes a new token with the next free id, 256. This rule is called a [[merge]]:

```
[aa] a  b  d  [aa] a  b  a  c      9 tokens    (97, 97) → 256
```

**Repeat.** Count again on the new list. `(256, a)` and `(a, b)` both appear twice. In a tie we take the pair we met first.

```
[aaa] b  d  [aaa] b  a  c          7 tokens    (256, 97) → 257
[aaab] d  [aaab] a  c              5 tokens    (257, 98) → 258
```

Three merges took 11 tokens down to 5. The list of merges on the right is the entire tokenizer. Nothing else is learned.

<predict-q id="p-vocab" kind="number" answer="259">

We started with 256 possible byte values and made 3 merges. How many different token ids exist now?

<div slot="reveal">

**259.** Ids 0 to 255 are the bytes, and 256, 257, 258 are the merges. The full list of tokens is the [[vocabulary]]. Its size is 256 plus the number of merges, plus a few [[special tokens|special-token]] added by hand (they come later). A model with "a vocabulary of about 200,000" learned about 200,000 merges this way, from a huge pile of text.

</div>
</predict-q>

The size matters because of what the model does with those ids.

<catch-up id="next-token-prediction"></catch-up>

<predict-q id="p-probs" kind="number" answer="259">

A model uses your tokenizer with its 259 ids. Each time it writes one token, how many probabilities does it produce?

<div slot="reveal">

**259**, one for every id, every time. It can write nothing that is not in the tokenizer's list. So a bigger vocabulary makes text shorter, but makes every step of the model bigger.

</div>
</predict-q>

## Code along

Five steps. Each cell has a gap marked `____`. Replace it with your code and press **Run**. A check tells you what it saw. Each step's code is carried into the next. Stuck? Press **Hint**.

### Step 1: text becomes bytes

<catch-up id="bytes-and-unicode">

In this lesson: the tokenizer starts from bytes, so every language and emoji is covered before it learns anything.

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
assert isinstance(_got, list), f'to_bytes should return a list of numbers. You returned {_got!r}. Start from text.encode("utf-8") and wrap it in list(...).'
assert _got == [104, 105], f'to_bytes("hi") should be [104, 105] (the byte for h, then the byte for i). You returned {_got!r}. Did you use text.encode("utf-8")?'
assert to_bytes("न") == [224, 164, 168], f'"न" is one character but three bytes in UTF-8: [224, 164, 168]. You returned {to_bytes("न")!r}. ord() gives one number per character, not its bytes. Use text.encode("utf-8"), then list(...).'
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

Your output should match the hand count above: `(97, 97)` four times, `(97, 98)` twice, the rest once.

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
assert not any(isinstance(_x, tuple) for _x in _got), f"You returned {_got!r}. The pair itself went into the output. Append new_id instead: one new token in place of the two old ones."
assert _got != [256, 256, 97, 98], "You returned [256, 256, 97, 98]. The middle 97 was merged twice, because i moved on by only 1. After a merge, skip past BOTH old tokens: i += 2."
assert _got == [256, 97, 98], f"merge([97, 97, 97, 98], (97, 97), 256) should be [256, 97, 98]: the first two 97s merge, the third is left alone. You returned {_got!r}."
assert merge([1, 2, 3], (9, 9), 256) == [1, 2, 3], "If the pair never appears, the list should come back unchanged."
assert merge([1, 2, 1, 2], (1, 2), 300) == [300, 300], f"Every copy of the pair should be replaced. merge([1, 2, 1, 2], (1, 2), 300) should be [300, 300]. You returned {merge([1, 2, 1, 2], (1, 2), 300)!r}."
</script>
<div data-hint>What goes into <code>out</code> in place of the two old tokens? The function was given it as an argument.</div>
<div data-hint>We consumed <code>ids[i]</code> and <code>ids[i + 1]</code>. The next unread position is two further on.</div>
</py-cell>

### Step 4: the merge loop

This is the training loop of a tokenizer. Count, pick the winner, merge, remember it. You write the three lines that matter.

The `if` line is given. It stops the loop when no pair appears twice. A pair seen once saves nothing, and on very repetitive text the list can shrink to a single token, which has no pairs at all.

<py-cell id="s4-train" title="Step 4 · train" needs="s1-bytes,s2-count,s3-merge" trace>
<script type="text/x-python" data-part="starter">
def train(text, num_merges):
    ids = to_bytes(text)
    merges = {}                           # (left, right) -> new id
    for step in range(num_merges):
        counts = count_pairs(ids)
        if not counts or max(counts.values()) < 2:
            break                         # no pair repeats any more: nothing worth merging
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
        if not counts or max(counts.values()) < 2:
            break                         # no pair repeats any more: nothing worth merging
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
assert isinstance(_first[0], tuple), f"pair should be a pair of ids such as (97, 97). Yours was {_first[0]!r}. max(counts.values()) gives the highest count, not the pair that has it. Use max(counts, key=counts.get)."
assert _first[0] == (97, 97), f"The first merge should be (97, 97), the most frequent pair in 'aaabdaaabac'. Yours was {_first[0]!r}. max(counts) alone compares the pairs themselves; use max(counts, key=counts.get) to compare their counts."
assert _first[1] == 256, f"The first new id should be 256, because 0 to 255 already mean single bytes. Yours was {_first[1]!r}."
assert len(set(_got.values())) == len(_got), f"Every merge needs its own new id: 256, then 257, then 258. Yours were {list(_got.values())!r}. step counts 0, 1, 2, so use 256 + step."
assert list(_got.values()) == [256, 257, 258][:len(_got)], f"New ids should go 256, 257, 258. Yours were {list(_got.values())!r}. Use 256 + step."
assert _got == {(97, 97): 256, (256, 97): 257, (257, 98): 258}, f"Expected {{(97, 97): 256, (256, 97): 257, (257, 98): 258}}. You returned {_got!r}. If only the first merge is right, check that ids is replaced by the merged list each time round."
</script>
<div data-hint><code>max(counts, key=counts.get)</code> returns the key whose value is largest.</div>
<div data-hint><code>step</code> is 0, 1, 2, … so the new id is <code>256 + step</code>.</div>
<div data-hint>You wrote the function that replaces a pair in step 3: <code>merge(ids, pair, new_id)</code>. Assign its result back to <code>ids</code>.</div>
</py-cell>

Press **Step through** on that cell, then **Next**, to watch `ids` shrink and `merges` grow, line by line.

### Step 5: encode new text, and decode it back

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="Training runs once and produces the merges dictionary. Encoding replays that dictionary on new text. The dictionary is the whole tokenizer.">
  <text x="12" y="28" font-size="19">train, once</text>
  <path class="ink" d="M40 38 L40 58 M33 50 L40 60 L47 50"/>
  <text x="20" y="88" font-size="19">merges = {</text>
  <text x="34" y="112" font-size="19">(97, 97): 256,</text>
  <text x="34" y="136" font-size="19">(256, 97): 257, …}</text>
  <path class="ink hl" d="M10 68 Q4 108 14 146 L222 147 Q236 108 228 68 Q120 62 10 68 Z"/>
  <path class="ink" d="M40 156 L40 176 M33 168 L40 178 L47 168"/>
  <text x="12" y="204" font-size="19">encode: replay it, in order</text>
  <text x="12" y="228" font-size="17" class="soft">this dict is the whole tokenizer</text>
</svg>
</figure>

Training is done once. After that, **encoding** replays the same merges, in the same order, on any new text. **Decoding** looks each id up and joins the bytes.

`build_vocab` is given. It makes the lookup table for decoding: each id, and the bytes it stands for.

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
assert decode([258, 100], _v) == "aaabd", f'decode([258, 100]) should be "aaabd". You returned {decode([258, 100], _v)!r}. Look each id up in vocab: vocab[i] is the bytes that id i stands for.'
for _t in ["hello", "नमस्ते", "🙂 ok", ""]:
    assert decode(encode(_t, _m), _v) == _t, f"decode(encode(x)) must give x back exactly. It failed for {_t!r}."
</script>
<div data-hint>Encoding uses the same <code>merge</code> function as training. The only difference is that the pairs are already chosen.</div>
<div data-hint><code>vocab[i]</code> is the bytes that id <code>i</code> stands for.</div>
</py-cell>

You now have a complete tokenizer: `train`, `encode`, `decode`. Next you try to break it. (Go deeper has a cell that runs yours on English, Hindi, code and emoji side by side.)

## Break it

<break-it id="b1">

**Experiment 1: a language it never saw.** Your tokenizer was trained on English sentences about cats. Now encode the Hindi word `नमस्ते`. Python counts six characters in it: `len("नमस्ते")` is 6.

<predict-q id="b1-p" kind="number" answer="18">

How many tokens will it be?

</predict-q>

<py-cell id="b1-cell" needs="s1-bytes,s2-count,s3-merge,s4-train,s5-encode">
<script type="text/x-python" data-part="starter">
corpus = "the cat sat on the mat. the dog sat on the log. " * 20
# Second run: remove the # from the next line, so that it trains on some Hindi too.
# corpus = corpus + "नमस्ते दुनिया। नमस्ते भारत। " * 20
merges = train(corpus, 60)
ids = encode("नमस्ते", merges)
print(len(ids), "tokens:", ids)
</script>
</py-cell>

<div slot="why">

**18 tokens for 6 characters.** Each character of Devanagari, the script Hindi is written in, is 3 bytes. No merge learned from English matches those bytes, so every byte stays its own token. The text is never rejected, which is the point of starting from bytes. It just costs three times its length.

Now remove the `#` in front of the second `corpus` line and run again: 18 drops to 9, because now those byte sequences were seen in training. Real tokenizers are trained on many languages, but not equally. Less training text means fewer merges, so the same sentence costs more tokens.

This is like a cache: text that looks like the training data is a hit, and everything else takes the slow path. The comparison stops at correctness. A cache miss gives the same answer more slowly. A tokenizer miss gives the model a longer, harder input.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: cut the output short.** A model stops writing when it hits its token limit, wherever that falls. Decode only the first 4 of those 18 tokens. Use strict decoding, Python's default, which refuses bytes that are not valid text.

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
# print(data.decode("utf-8", errors="replace"))   # forgiving. Second run: remove the first # on this line
print(data.decode("utf-8"))                       # strict: fails on bytes that are not valid text
</script>
</py-cell>

<div slot="why">

`UnicodeDecodeError: ... unexpected end of data`. Four tokens are four bytes: the three bytes of `न` and the first byte of `म`. One third of a character is not text.

**A token is not a character, and a token boundary is not a character boundary.** Remove the first `#` on the forgiving line and run again. With `errors="replace"` you get `न�` instead of a crash (the strict line below it still fails). That `�` mark is what you see in a chat interface that shows text as it arrives, when an emoji or a non-Latin character comes split across two chunks. The fix in production code is to hold bytes back until they form a complete character, and only then show them.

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

In your tokenizer `the` is `[257]` and ` the` is `[32, 257]`: the same id, plus 32 for the space. But look at `the cat`. It starts with `258`, which is `the ` with the space *after*. Whether a space joins the word before it, the word after it, or stands alone depends only on which pair was more frequent at the moment of that merge.

GPT's tokenizers handle spaces one particular way: the text is first split so that a space sticks to the front of the following word. That is why ` strawberry` was one token and `strawberry` was three in the Predict question. So a word at the very start of a prompt can be different tokens from the same word in the middle of a sentence. When you build prompts by joining strings, a stray or missing space changes the tokens the model sees.

</div>
</break-it>

## In real models

What you built is, in outline, what every current model with a published tokenizer uses. The differences are in scale and in a few rules added around the merge loop. What lasts:

- **The tokenizer is a separate program, trained once, then frozen.** It is trained before the model and never changes afterwards, because every number the model learned is tied to a token id. A new tokenizer means a new model.
- **Each model family has its own.** The same sentence is a different number of tokens for GPT, Claude, Llama and Qwen. A count from one vendor's tokenizer says nothing reliable about another's.
- **Real tokenizers split the text first, then merge inside each piece.** GPT-2 split with a regular expression so that `dog`, `dog.` and `dog!` would not become three unrelated tokens. The split rule is why a space sticks to the front of the next word. You build this in Go deeper.
- **Special tokens are added by hand, after training.** Markers such as "end of text" get ids above the merges. They are never produced by encoding ordinary text.

<right-now checked="2026-12-25">

**OpenAI**

- The `tiktoken` library lists seven encodings. `o200k_base` is mapped to GPT-4o, GPT-4.1, the o-series and the GPT-5 family. <claim-tag kind="documented"></claim-tag> Its highest id is 200,018, so its size is 200,019 (counted from OpenAI's file).
- The current flagship is GPT-6.3 Astra ([OpenAI models page](https://developers.openai.com/api/docs/models)). <claim-tag kind="documented"></claim-tag> `tiktoken` has no entry for any GPT-6 model: asking for one raises an error.
- Which encoding GPT-6 uses has not been published. <claim-tag kind="not-public"></claim-tag> A third-party test quoted in [tiktoken issue 608](https://github.com/openai/tiktoken/issues/608) found the first GPT-6 models gave the same counts as GPT-5 models on its test texts. So it is probably still `o200k_base`, unconfirmed. <claim-tag kind="inferred"></claim-tag>
- To count on the server, OpenAI documents a free endpoint, `POST /v1/responses/input_tokens`. <claim-tag kind="documented"></claim-tag>

**Anthropic**

- The docs offer no local tokenizer for current Claude models. <claim-tag kind="inferred"></claim-tag> They give a free endpoint, `POST /v1/messages/count_tokens`, and call its result "an estimate". <claim-tag kind="documented"></claim-tag>
- Claude 4.7 and later use a newer tokenizer: "The same input text produces approximately 30 percent more tokens than on earlier models." <claim-tag kind="documented"></claim-tag>
- Its algorithm and vocabulary size are not published. <claim-tag kind="not-public"></claim-tag> Do not count Claude tokens with `tiktoken`. <claim-tag kind="inferred"></claim-tag>

**Open models.** Every one checked uses BPE. Sizes are the vocabulary without the special tokens added on top:

| Model | Tokenizer | Vocabulary |
|---|---|---|
| Llama 3 | BPE, loaded through tiktoken | 128,000 |
| Llama 4 | BPE, loaded through tiktoken | 200,000 |
| Qwen4 | BPE, loaded through tiktoken | 248,044 |
| DeepSeek-V4.1-Flash | byte-level BPE | 128,000 |
| Mistral Large 4 | BPE ("Tekken") | 203,800 |
| Gemma 3 | SentencePiece in BPE mode | 262,144 |

Gemma's 262,144 is the whole file, which includes some special pieces. Google's Gemini docs name no algorithm. The Gemma 3 paper says Gemma 3 uses "the same tokenizer as Gemini 2.0".

**Rules of thumb, in each vendor's words.** OpenAI: "1 token is approximately 4 characters" and "three-quarters of a word". Anthropic, current models: "1M tokens is roughly 555k words", which is nearer half a word per token. The famous 0.75 is not a constant.

Sources: [tiktoken model table](https://github.com/openai/tiktoken/blob/main/tiktoken/model.py) · [OpenAI: counting tokens](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them) · [Anthropic: token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting) · [Anthropic: models overview](https://platform.claude.com/docs/en/models/overview) · [Llama 3 paper](https://arxiv.org/abs/2407.21783) · [Llama 4 tokenizer code](https://github.com/meta-llama/llama-models/blob/main/models/llama4/tokenizer.py) · [Qwen4 tokenizer notes](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/README-tokenizer.md) · [DeepSeek-V4.1-Flash](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214) · [Mistral Large 4](https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B) · [Gemma 3 paper](https://arxiv.org/abs/2503.19786)

</right-now>

Two teams met the same fact, that the tokenizer sets the bill, and went opposite ways. Read the problem in the first card and write what you would do before you open the answer.

<wild-card id="sarvam-indic-tokenizer" ask></wild-card>

<wild-card id="anthropic-tokenizer-change"></wild-card>

**What to do with this as an engineer**

1. Count with the vendor's own counter for the exact model id you will call. Treat any other number as a rough guess.
2. Leave a margin when you budget a context window. Counts are estimates, and vendors add tokens of their own around your messages.
3. Re-measure cost and context fit whenever you change model, even within one vendor.
4. If your users write in Hindi, Tamil or any language other than English, measure tokens on their real text before you promise a price. You cannot change a vendor's tokenizer, so your choices are to budget for the higher count, keep prompts short, or pick a model whose tokenizer was built for those languages, as in the Sarvam card above.

## Go deeper

### Your tokenizer on four kinds of text

Run the tokenizer you built on English, Hindi, code and emoji, and compare with the real tokenizer's numbers in the Play box.

<py-cell id="s6-compare" title="Your tokenizer on English, Hindi, code and emoji" needs="s1-bytes,s2-count,s3-merge,s4-train,s5-encode">
<script type="text/x-python" data-part="starter">
corpus = ("the cat sat on the mat. the dog sat on the log. "
          "the cat and the dog sat on the mat and the log. ") * 20
merges = train(corpus, 60)            # try 0, 10 and 150 too
vocab = build_vocab(merges)
print(len(merges), "merges learned")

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

English: 22 characters, 4 tokens. Hindi: 19 characters, 51 bytes, 51 tokens. The tokenizer only learned from English, so everything else falls back to one token per byte. It also printed `36 merges learned`, not 60: after 36 no pair repeated, so training stopped by itself. Change `samples` and `corpus` and run it again.

### Why not just letters, or just words?

Both ends of the range have been tried. Seeing why they lose explains every choice a tokenizer makes.

| | Characters or bytes | Words | Subwords (BPE) |
|---|---|---|---|
| Vocabulary | tiny (256 for bytes) | huge, and never complete | chosen: about 50,000 to 260,000 in the models in this lesson |
| Unknown input | impossible | constant (names, typos, new words) | impossible, if built on bytes |
| Sequence length | long: about 4 to 5 times more steps for English | short | short for common text, long for rare text |
| What the model must learn | spelling, then words, then meaning | meaning only | mostly meaning, some spelling |

A word tokenizer that meets a word outside its list has only one move: replace it with a catch-all "unknown" token. The model then knows that something was there and nothing about what it was. A new name, a typo or next year's emoji all turn into the same blank.

Length is the cost that decides it. A model does work for every token. One part of that work, called [[attention]], compares every token with every other one, so text that is 4 times longer costs more than 4 times as much. BPE spends its vocabulary where the data is: common strings become one token, and rare strings stay spelled out in pieces.

### Where BPE came from

Byte-pair encoding began as file compression. Philip Gage described it in the *C Users Journal* in February 1994: find "the most frequently occurring pairs of adjacent bytes in the data" and replace them "with a byte that was not in the original data", repeating until nothing is left to gain ([Gage 1994](https://jacobfilipp.com/DrDobbs/articles/CUJ/1994/9402/gage/gage.htm)). His version could only make as many merges as there were unused byte values. A tokenizer has no such limit, because it invents new ids above 255.

In 2015 Sennrich, Haddow and Birch adapted it for machine translation: "Instead of merging frequent pairs of bytes, we merge characters or character sequences" ([arXiv 1508.07909](https://arxiv.org/abs/1508.07909), accepted at ACL 2016). What they showed is narrower than its fame suggests. It was tested on translation, for two language pairs, and improved over a dictionary baseline by 1.1 and 1.3 BLEU (BLEU is a score for translation quality; higher is better). It worked on characters inside words that were already split, and never merged across a word boundary. It said nothing about language models.

GPT-2 made the version you built: BPE on raw bytes. "A byte-level version of BPE only requires a base vocabulary of size 256", and "the vocabulary is expanded to 50,257" ([GPT-2 paper](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf)). OpenAI's published files show where that number comes from: 256 bytes, exactly 50,000 merges, and one special token, `<|endoftext|>`, with id 50256.

Optional viewing: Karpathy builds the same tokenizer in ["Let's build the GPT Tokenizer"](https://www.youtube.com/watch?v=zduSFxRajkE) (20 Feb 2024). The matching chapters are [the algorithm walkthrough at 23:50](https://www.youtube.com/watch?v=zduSFxRajkE&t=1430s), [counting pairs at 28:35](https://www.youtube.com/watch?v=zduSFxRajkE&t=1715s), [merging at 30:36](https://www.youtube.com/watch?v=zduSFxRajkE&t=1836s), [the training loop at 34:58](https://www.youtube.com/watch?v=zduSFxRajkE&t=2098s), [decoding at 42:47](https://www.youtube.com/watch?v=zduSFxRajkE&t=2567s) and [encoding at 48:21](https://www.youtube.com/watch?v=zduSFxRajkE&t=2901s). His functions are named `get_stats` and `merge`; ours are `count_pairs` and `merge`.

### The arithmetic of one merge

Take the first merge in `aaabdaaabac` again, slowly, because it hides a trap.

1. We counted `(a, a)` **4** times.
2. So you might expect the list to shrink by 4. It shrank by **2**: 11 tokens became 9.
3. The reason is overlap. In `a a a` there are two `(a, a)` pairs, but they share the middle `a`. Once the first two are merged, the middle one is used up.
4. So a pair's count is an upper limit on what a merge saves, not the exact saving. For pairs of two different tokens, such as `(a, b)`, the count is exact, because they cannot overlap themselves.

BPE is **greedy**: at each step it takes the pair that looks best right now and never goes back to change an earlier choice. It is not guaranteed to find the shortest possible encoding of the text. It is used because it is simple, fast and good enough.

### The split-first rule

Train your tokenizer on enough English and it will learn tokens such as `. T` or `, a` that straddle two words. They are frequent, so BPE merges them, but they are useless as units of meaning. GPT-2 described the same problem: "We observed BPE including many versions of common words like dog since they occur in many variations such as dog. dog! dog?" Its fix: "we prevent BPE from merging across character categories", with "an exception for spaces".

In practice the text is first cut into chunks by a regular expression, and merges only happen inside a chunk. GPT-2's pattern, from OpenAI's `encoder.py`:

```
's|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+
```

Read ` ?\p{L}+` as "an optional space, then letters". That optional leading space is the whole reason ` strawberry` and `strawberry` differ. OpenAI's newer encodings add one more rule that matters: digits are cut into groups of at most three (`\p{N}{1,3}`), counted from the left, so `1234567` is always `123`, `456`, `7`. You can check that in the Play box.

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

A model needs markers that ordinary text can never produce: end of document, start of a chat turn, a tool call. These are **special tokens**. They are given ids by hand, above the merges, and the encoder inserts them only when asked. In GPT-2 the only one is `<|endoftext|>` at id 50256. The newer `o200k_base` has 199,998 ordinary tokens, then `<|endoftext|>` at 199999 and `<|endofprompt|>` at 200018. The ids in between are unused. Size is counted as the highest id plus one, which is why it is given as 200,019.

The design rule: **text from a user must never be allowed to turn into a special token.** If someone types the 13 characters `<|endoftext|>` into your app and your encoder maps them to id 50256, that user has just written a control instruction. It is the same class of bug as SQL injection: data crossing into the control channel. Encode untrusted text with special-token matching off, so that the string becomes ordinary tokens such as `<` and `|`. The Play box does this: type `<|endoftext|>` there and you get seven ordinary tokens. The lesson on chat templates in module 5 returns to this.

### Choosing the vocabulary size

The number of merges is the one setting of BPE that you choose before training. Such a setting is called a [[hyperparameter]]. Sennrich et al. said so directly: the number of merge operations "is the only hyperparameter of the algorithm". Raising it trades three things.

- **Shorter sequences.** More merges, fewer tokens per document, so more text fits in the window and each request costs less computation.
- **A bigger table inside the model.** The model stores one list of numbers per token id (its [[embedding]]), and produces one score per token id for every prediction. With 200,000 ids and lists of 4,096 numbers each, to pick a round size, that table alone is about 800 million numbers.
- **Rarer tokens.** The 190,000th merge is a string that seldom appears. The model sees it too rarely to learn it well.

The last point has a famous failure. In 2023 Rumbelow and Watkins found tokens in GPT-2 and GPT-3, such as ` SolidGoldMagikarp`, that the models could not repeat back. Their hypothesis: these were tokens "which had very little involvement in training" ([LessWrong, 5 Feb 2023](https://www.lesswrong.com/posts/aPeJE8bSo6rAFoLqg/solidgoldmagikarp-plus-prompt-generation)). A later peer-reviewed study confirmed the pattern across models: tokens "present in the tokenizer vocabulary but that are nearly or entirely absent during model training" ([Land and Bartolo, EMNLP 2024](https://arxiv.org/abs/2405.05417)). It happens because the tokenizer and the model are trained separately, sometimes on different data.

Shipped vocabularies have grown over time: 50,257 (GPT-2), 100,277 (`cl100k_base`), 200,019 (`o200k_base`), and 128,000 to 262,144 in the open models listed above.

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

**Arithmetic depends on how digits are cut. Measured, on older models.** Singh and Strouse tested GPT-3.5 and GPT-4 in 2023. Those tokenizers group digits from the left, so `1234567` becomes `123 456 7`, while place value runs from the right. Forcing right-to-left groups by writing commas (`1,234,567`) raised GPT-4's accuracy on their arithmetic test from 84.4% to 98.9%, and GPT-3.5's from 75.6% to 97.8% ([arXiv 2402.14903](https://arxiv.org/abs/2402.14903), figure 1). The authors add that larger models are better at overriding the effect.

**Code got its own tokens. Documented.** Indentation is runs of spaces. For Codex, OpenAI added "an additional set of tokens for representing whitespace runs of different lengths", which let it "represent code using approximately 30% fewer tokens" ([Codex paper, 2021](https://arxiv.org/abs/2107.03374)). Counting the Codex vocabulary file shows 24 such tokens, for runs of 2 to 25 spaces.

**Counting the r's in "strawberry". Mixed evidence.** The model never sees letters, only ids such as 302, 1618, 19772, so it has to learn spelling indirectly. That is a plausible cause, and it is usually stated as fact. The research is less tidy. One study found counting accuracy changes when the same word is tokenized differently ([Zhang et al., 2024](https://arxiv.org/abs/2410.19730)). A larger benchmark found that for *counting*, tokenization is only "weakly correlated with correctness" and that word length and the true count matter more, while for *where a letter sits in a word*, longer tokens clearly hurt ([CharBench, AAAI-26](https://arxiv.org/abs/2508.02591)). We found no statement from a model vendor that attributes the error to tokenization. Say "tokenization makes it harder", not "tokenization is why".

### Other ways to cut text

You will meet three more names. They get their own lesson next; here is enough to place them.

- **WordPiece** (BERT) also merges upward, but scores a pair by how much more often it appears together than its parts would suggest: its frequency divided by the product of the two parts' frequencies. Hugging Face notes that Google never released the training code, so public versions are a best reconstruction ([LLM course, chapter 6](https://huggingface.co/learn/llm-course/chapter6/6)).
- **Unigram** runs the other way: start with a very large vocabulary and remove tokens until it is the size you want ([Kudo 2018](https://arxiv.org/abs/1804.10959)).
- **SentencePiece** is a library, not an algorithm. It can train BPE or Unigram. Gemma 3 uses its BPE mode.

And the question people keep asking: can we delete the tokenizer and let the model read bytes? Research says increasingly yes. ByT5 ran a standard model directly on raw bytes in 2021. Meta's Byte Latent Transformer (2024) groups bytes into patches of varying size and reports that it "matches tokenization-based LLM performance at scale". H-Net (2025) learns where to cut. Practice says not yet: as of December 2026, every released model whose files were opened for this lesson ships a BPE vocabulary. Solidity: single papers and research models, nothing in a production model.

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
- **A tokenizer change is a breaking change.** The vocabulary size fixes the size of the model's input table and of its output. You cannot swap tokenizers on a trained model, and a vendor's new tokenizer means every stored token count is stale.

### Harder exercises

1. Train with 0, 10, 100 and 1,000 merges on the same 5 KB of text (any long article will do). For each, print the bytes per token of the training text. Where does the curve flatten, and why? What does the `if` line in `train` do when you ask for 1,000?
2. Give `encode` a `special` argument: a dictionary such as `{"<|end|>": 1000}`. Split the text on those strings first, encode the pieces normally and insert the special ids between them. Then add an `allow_special=False` default under which the same string is encoded as ordinary bytes.
3. Change the tie-break in `train` from "first seen" to "smallest pair". Train both on the same text and count how many merges differ. Then encode with one and decode with the other. What does this tell you about sharing a tokenizer by description instead of by file?
4. Rewrite `train` to count over unique chunks with frequencies, as in "Training it fast", and time both versions on 200 KB of text.
5. Train on English with 200 merges, then measure bytes per token on English, Hindi and Python source. Add 50 KB of Hindi to the training text and measure again. How much did English get worse?

### Interview questions

**Why do language models use subword tokens instead of words or characters?**
Words give short sequences but a vocabulary that is never complete, so unknown words fail. Characters or bytes give a small, complete vocabulary but sequences several times longer, and cost grows faster than length. Subwords let frequent strings be one token and rare strings be spelled out, which bounds the vocabulary and keeps common text short.

**Walk me through BPE training.**
Start with the text as bytes, so 256 base tokens. Repeat: count adjacent pairs, take the most frequent, assign it a new id, replace every occurrence, record the merge. Stop at the target vocabulary size. The ordered merge list is the tokenizer. Mention the split-first step, and that the vocabulary size equals 256 plus merges plus special tokens.

**Why can a byte-level BPE tokenizer never produce an unknown token?**
Any string is a sequence of UTF-8 bytes and all 256 byte values are in the base vocabulary. In the worst case nothing merges and the text is one token per byte.

**A prompt costs 30% more after we switched models at the same vendor. What would you check first?**
The tokenizer. Different models can have different tokenizers, so the same text is a different number of tokens. Re-count real traffic with the vendor's counter for the new model id, and re-check context-window fit and any cached-prefix assumptions.

**What are the trade-offs of a larger vocabulary?**
Shorter sequences and more text per context window, against a larger table of token embeddings, a larger output, and more rarely seen tokens that the model learns poorly, including under-trained "glitch" tokens.

**Why does ` hello` tokenize differently from `hello`?**
Because the split-first rule attaches a leading space to the following word, so a word in the middle of a sentence and the same word at the start of a string are different byte sequences, and they met different merges.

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
