---
id: 0-start/what-an-llm-is
title: What an LLM is
build: A next-word predictor made by counting, the wall it runs into, and the same loop around a neural model.
minutes: 20
moving: false
checked: 2026-12-25
review_after: 2027-06-23
needs: ["generate-loop", "probability-distribution-basics", "python-zip-enumerate", "python-comprehensions"]
widget: what-an-llm-is
sources:
  - Jurafsky and Martin, Speech and Language Processing (3rd ed. draft), chapter 3, N-gram Language Models | https://web.stanford.edu/~jurafsky/slp3/3.pdf | 2026-08-19
  - Shannon, A Mathematical Theory of Communication (reprint with corrections) | https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf | 1948-07
  - Shannon, Prediction and Entropy of Printed English | https://www.princeton.edu/~wbialek/rome/refs/shannon_51.pdf | 1951-01
  - Karpathy, [1hr Talk] Intro to Large Language Models | https://www.youtube.com/watch?v=zjkBMFhNj_g | 2023-11-22
  - Karpathy, The spelled-out intro to language modeling: building makemore | https://www.youtube.com/watch?v=PaCmpygFfXo | 2022-09-07
  - Eldan and Li, TinyStories: How Small Can Language Models Be and Still Speak Coherent English? | https://arxiv.org/abs/2305.07759 | 2023-05-12
  - roneneldan, TinyStories-3M model card and config.json | https://huggingface.co/roneneldan/TinyStories-3M | 2023-05-17
  - roneneldan, TinyStories dataset card and files | https://huggingface.co/datasets/roneneldan/TinyStories | 2024-08-12
  - onnx-community, TinyStories-3M-ONNX model files | https://huggingface.co/onnx-community/TinyStories-3M-ONNX | 2025-03-12
  - Hugging Face TB, SmolLM2-135M model card | https://huggingface.co/HuggingFaceTB/SmolLM2-135M | 2025-02-06
  - DeepSeek, DeepSeek-V4.1-Flash model files | https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214 | 2026-12-14
  - DeepSeek, DeepSeek-V4.1-Flash model card | https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash | opened 2026-12-25
  - Moonshot AI, Kimi-K3.1-Pro model files | https://huggingface.co/moonshotai/Kimi-K3.1-Pro | 2026-12-17
  - Anthropic, Models overview | https://platform.claude.com/docs/en/models/overview | opened 2026-12-25
  - OpenAI, Models | https://developers.openai.com/api/docs/models | opened 2026-12-25
  - Hard et al., Federated Learning for Mobile Keyboard Prediction | https://arxiv.org/abs/1811.03604 | 2018-11-08
  - Liu et al., Infini-gram: Scaling Unbounded n-gram Language Models to a Trillion Tokens | https://arxiv.org/abs/2401.17377 | 2024-01-30
  - vLLM, Speculative decoding | https://docs.vllm.ai/en/latest/features/speculative_decoding/ | 2026-12-12
---

A language model is a program that predicts what comes next in a text. In this lesson you make one from a story of 90 words, by counting. Then you find out why no table of counts can ever be big enough, and what a large language model does instead.

## Predict

<predict-q id="p-output" kind="choice">

You count, in a short children's story, which word follows which. Then you use those counts to write new text, one word at a time. What comes out?

- The story again, word for word
- Random words in a random order
- <span data-correct>Text where each pair of neighbouring words fits, but the whole wanders</span>
- Nothing: counting cannot write

<div slot="reveal">

**Each pair fits. The whole wanders.** One run on the story below wrote: `once upon a little girl saw the little boy named lily and tom played in the`.

Every pair of neighbours in it (`a little`, `little girl`, `girl saw`) is from the story. The sentence is not.

</div>
</predict-q>

## Play

The box holds a short story. Everything under it is computed from the text in the box, as you type.

<count-play id="ct"></count-play>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 244" role="img" aria-label="The whole method. Text goes in. Each word and the word after it are tallied into a table. One row of the table gives the probabilities for the next word.">
  <text x="12" y="28" font-size="20">"… the little girl saw the …"</text>
  <path class="ink" d="M40 38 L40 60 M33 52 L40 62 L47 52"/>
  <text x="58" y="56" font-size="16" class="soft">tally each word + the next</text>
  <text x="14" y="92" font-size="19">the → little ||||</text>
  <text x="14" y="116" font-size="19">the → park |||</text>
  <text x="14" y="140" font-size="19">little → girl |||</text>
  <path class="ink hl" d="M8 72 Q2 110 10 150 L210 151 Q222 110 214 72 Q110 66 8 72 Z"/>
  <path class="ink" d="M40 160 L40 182 M33 174 L40 184 L47 174"/>
  <text x="14" y="210" font-size="19">one row = what comes next</text>
  <text x="14" y="230" font-size="16" class="soft">this table is the whole model</text>
</svg>
</figure>

Two things to try:

1. **Read one row.** The row for `the` is open: the four words that followed `the` in the story, and how often. Click another row.
2. **Press Write 15 words** a few times. Each new word is picked at random from the row of the word before it, and a longer bar is picked more often. **New seed** starts again with different picks.

Now watch it slowly. The player counts the start of your text one pair at a time, turns one row into probabilities, and writes five words. It stops once to ask you a question.

<flow-player flow="count-table" input-from="#ct" title="From text, to table, to text"></flow-player>

## The idea

A [[language model|language-model]] answers one question: given the text so far, what tends to come next? Its answer is never one word. It is a probability for every [[token]] it knows. (Here a token is a whole word. In real models it is usually a piece of one.)

<catch-up id="probability-distribution-basics">

In this lesson: after `little`, the table gives `girl` 0.5 and `boy` 0.5, and 0 to each of the other 31 words. 0.5 + 0.5 = 1.

</catch-up>

To write, code around the model picks one token from that answer, adds it to the end of the text, and asks again. Predict, pick, add, repeat. The Write button did exactly this, and nothing else happens when a model "writes".

### Count what comes next

Where do the probabilities come from? The simplest answer: count. For every word in a text, tally the word that follows it. That table is the entire model.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="The row for the word the. It was followed by little 4 times, park 3 times, red 2 times and blue 2 times, 11 in all. Dividing each count by 11 gives the probabilities: little is 4 divided by 11, about 36 percent.">
  <text x="12" y="30" font-size="21">after "the":</text>
  <text x="24" y="62" font-size="20">little</text><text x="110" y="62" font-size="20">||||</text><text x="190" y="62" font-size="20">4</text>
  <text x="24" y="90" font-size="20">park</text><text x="110" y="90" font-size="20">|||</text><text x="190" y="90" font-size="20">3</text>
  <text x="24" y="118" font-size="20">red</text><text x="110" y="118" font-size="20">||</text><text x="190" y="118" font-size="20">2</text>
  <text x="24" y="146" font-size="20">blue</text><text x="110" y="146" font-size="20">||</text><text x="190" y="146" font-size="20">2</text>
  <path class="ink" d="M16 158 L232 158"/>
  <text x="24" y="184" font-size="18" class="soft">11 in all</text>
  <text x="190" y="184" font-size="20">11</text>
  <text x="14" y="224" font-size="20">little = 4 ÷ 11 = 36%</text>
  <path class="ink hl" d="M10 234 Q110 242 226 232"/>
</svg>
</figure>

A count becomes a probability by one division: the count, over the total of its row. In the story `the` was followed by `little` 4 times, `park` 3 times, `red` twice and `blue` twice: 11 in all. So `little` gets 4 ÷ 11 = 36%.

<predict-q id="p-park" kind="number" answer="27" tolerance="1">

What probability does the table give `park` after `the`? Answer in percent, as a whole number.

<div slot="reveal">

**27%**, because 3 ÷ 11 = 0.27.

That is all the mathematics in this model. Every word the story never put after `the` gets 0%.

</div>
</predict-q>

Small and bad as it is, this is a real language model, with the interface every language model has: tokens in, a probability for every token out.

### The table cannot grow

One word back is too little: after `the`, the table cannot know whether the sentence was about Lily or Tom. The fix seems obvious: look two words back, or three. A row is then a **context**: the last few words together.

<predict-q id="p-rows" kind="choice">

The story has 33 different words, so a table that looks one word back has at most 33 rows. How many rows can a table have that looks three words back?

- 99
- 1,089
- <span data-correct>35,937</span>
- It depends on how long the story is

<div slot="reveal">

**35,937**, which is 33 × 33 × 33: any of the 33 words, in each of the three places.

The story has only 90 words, so it fills 68 of those rows. Over 99.8% of the table stays empty.

</div>
</predict-q>

Here are both numbers for the text in the Play box. To hear the difference, set **Looks back** there to 2 or 3 words and write again.

<table-blowup for="#ct"></table-blowup>

**Rows possible** is multiplied by the number of different words at every step. **Rows seen** can never be more than the number of words in the text. No text is long enough to keep up.

So an empty row is the normal case. Jurafsky and Martin's textbook: "language is creative; new sentences are invented all the time". A table has nothing to say about a row it never saw, and it learns nothing from a near miss: `the red ball` tells it nothing about `the red boat`.

### A function instead of a table

The way out is to stop storing rows and compute the answer. Compare two ways to square a number.

```python
SQUARES = {1: 1, 2: 4, 3: 9}      # a table: it knows three answers

def square(x):                    # a function: it knows all of them
    return x * x
```

`SQUARES[4]` is a `KeyError`. `square(4)` is 16. The function is smaller than the table, and it covers rows the table never had.

A [[neural network|neural-network]] is a function of the second kind, for language. Tokens go in, a fixed sequence of arithmetic runs, and a probability for every token comes out. The arithmetic uses a long list of numbers: the [[parameters|parameter]], also called weights.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="A common mistake, crossed out: a bigger table. The right version: a function with numbers in it. Tokens go in, probabilities come out, and the numbers inside are called parameters.">
  <text x="14" y="34" font-size="22">a bigger table</text>
  <path class="ink no" d="M8 29 L168 22"/>
  <text x="182" y="34" font-size="17" class="soft">no</text>
  <path class="ink" d="M44 46 L44 70 M37 62 L44 72 L51 62"/>
  <text x="14" y="98" font-size="17" class="soft">tokens in</text>
  <path class="ink" d="M92 92 L116 92 M108 85 L118 92 L108 99"/>
  <path class="ink hl" d="M126 70 Q120 96 128 122 L250 123 Q260 96 252 70 Q190 64 126 70 Z"/>
  <text x="140" y="94" font-size="19">function</text>
  <text x="136" y="114" font-size="15" class="soft">0.31 −1.2 0.07 …</text>
  <path class="ink" d="M190 130 L190 152 M183 144 L190 154 L197 144"/>
  <text x="58" y="178" font-size="17" class="soft">a probability for every token</text>
  <text x="14" y="214" font-size="19">the numbers inside</text>
  <text x="14" y="238" font-size="19">= parameters</text>
  <path class="ink hl" d="M12 244 Q70 250 126 243"/>
</svg>
</figure>

Here is one: a small network, trained on children's stories, that runs in your browser. Press **Load the model** (about 23 MB, once).

<model-play id="mp-idea" prompt="Once upon a time there was a little"></model-play>

Your table's row for `little` says `girl` 50%, `boy` 50% and nothing else. The network says ` girl` about 67%, ` boy` about 18%, then ` bird`, ` bunny`, ` dog`, and a number for every one of its 50,257 tokens. And it read the whole prompt (the text in the box), not one word.

The comparison with `square` stops at who wrote the rule. Nobody can write down the rules of language, so a network's code holds none: it is the same arithmetic whatever the text. The parameters decide what comes out, and nobody types those in either. A training program sets them, so that the function predicts the next token of a very large text as well as it can ([the next lesson](#/l/0-start/training-vs-inference)). The result is an approximation, and it can be wrong.

That is a **large language model**, or [[LLM|llm]]: the same question, the same loop, and in place of the table a function with very many parameters. "Large" counts them. This network has about 8 million. The maker of one open model states about 2.8 trillion.

## Code along

Four steps. Each cell has a gap marked `____`. Replace it with your code and press **Run**. A check tells you what it saw, and **Hint** helps one step at a time. Each step's code is carried into the next. `TEXT` is the story from the Play box.

### Step 1: count what follows what

<catch-up id="python-zip-enumerate">

In this lesson: `zip(words, words[1:])` gives `('once', 'upon')`, then `('upon', 'a')`: each word with the word after it.

</catch-up>

The table is a dict of dicts. The key is a word. The value is its row: every word that followed it, and how often.

<py-cell id="s1-count" title="Step 1 · count_next">
<script type="text/x-python" data-part="starter">
TEXT = """Once upon a time there was a little girl named Lily. Lily loved the red ball.
One day Lily went to the park with the red ball.
Once upon a time there was a little boy named Tom. Tom loved the blue kite.
One day Tom went to the park with the blue kite.
The little girl saw the little boy. The little boy saw the little girl.
Lily and Tom played in the park all day. They were happy."""

def tokenize(text):
    # Lower-case the text, and make every full stop or comma a word of its own.
    for mark in ".,!?;:":
        text = text.replace(mark, f" {mark} ")
    return text.lower().split()

def count_next(words):
    table = {}                                   # word -> {next word: how many times}
    for prev, nxt in zip(words, words[1:]):      # each word, with the word after it
        row = table.setdefault(prev, {})         # the row for prev (made empty the first time)
        row[nxt] = ____                          # one more sighting of nxt after prev
    return table

words = tokenize(TEXT)
table = count_next(words)
print(len(words), "words,", len(table), "rows")
print("after 'the':   ", table.get("the"))
print("after 'little':", table.get("little"))
</script>
<script type="text/x-python" data-part="solution">
TEXT = """Once upon a time there was a little girl named Lily. Lily loved the red ball.
One day Lily went to the park with the red ball.
Once upon a time there was a little boy named Tom. Tom loved the blue kite.
One day Tom went to the park with the blue kite.
The little girl saw the little boy. The little boy saw the little girl.
Lily and Tom played in the park all day. They were happy."""

def tokenize(text):
    # Lower-case the text, and make every full stop or comma a word of its own.
    for mark in ".,!?;:":
        text = text.replace(mark, f" {mark} ")
    return text.lower().split()

def count_next(words):
    table = {}                                   # word -> {next word: how many times}
    for prev, nxt in zip(words, words[1:]):      # each word, with the word after it
        row = table.setdefault(prev, {})         # the row for prev (made empty the first time)
        row[nxt] = row.get(nxt, 0) + 1           # one more sighting of nxt after prev
    return table

words = tokenize(TEXT)
table = count_next(words)
print(len(words), "words,", len(table), "rows")
print("after 'the':   ", table.get("the"))
print("after 'little':", table.get("little"))
</script>
<script type="text/x-python" data-part="check">
_t = count_next("a b a b a c".split())
assert isinstance(_t, dict), "count_next should return the table, a dict."
assert _t.get("a", {}).get("b") != 1, "In 'a b a b a c' the word b follows a twice, but your table says once. Each sighting must add 1 to what was already there: row.get(nxt, 0) + 1. Setting the cell to 1 forgets the earlier sightings."
assert _t == {"a": {"b": 2, "c": 1}, "b": {"a": 2}}, f"For 'a b a b a c' the table should be {{'a': {{'b': 2, 'c': 1}}, 'b': {{'a': 2}}}}. You returned {_t!r}."
assert count_next(["x"]) == {}, "One word has no word after it, so the table should be empty."
</script>
<div data-hint>The first time you meet a pair, <code>nxt</code> is not in the row yet. <code>row.get(nxt, 0)</code> gives 0 then, not an error.</div>
<div data-hint>New count = old count + 1: <code>row.get(nxt, 0) + 1</code>.</div>
</py-cell>

### Step 2: counts become probabilities

<catch-up id="python-comprehensions">

In this lesson: `{nxt: count / total for nxt, count in row.items()}` is a new dict with the keys of `row`, and each count divided by the total.

</catch-up>

<py-cell id="s2-probs" title="Step 2 · to_probs" needs="s1-count">
<script type="text/x-python" data-part="starter">
def to_probs(row):
    total = ____                                 # how many times anything followed this word
    return {nxt: ____ for nxt, count in row.items()}

probs = to_probs(table.get("the", {}))
for nxt, p in probs.items():
    print(f"the -> {nxt:7} {p:.3f}")
print("sum:", round(sum(probs.values()), 6))
</script>
<script type="text/x-python" data-part="solution">
def to_probs(row):
    total = sum(row.values())                    # how many times anything followed this word
    return {nxt: count / total for nxt, count in row.items()}

probs = to_probs(table.get("the", {}))
for nxt, p in probs.items():
    print(f"the -> {nxt:7} {p:.3f}")
print("sum:", round(sum(probs.values()), 6))
</script>
<script type="text/x-python" data-part="check">
_row = {"b": 2, "c": 1, "d": 1}
_p = to_probs(_row)
assert isinstance(_p, dict), "to_probs should return a dict: next word -> probability."
assert _p != _row, "You returned the counts unchanged. Divide each count by the row's total: count / total."
_sum = sum(_p.values())
assert abs(_sum - 4 / 3) > 1e-9, "Your probabilities add up to 1.33. total was 3, the number of DIFFERENT next words (len(row)). It must be the number of sightings: 2 + 1 + 1 = 4, which is sum(row.values())."
assert abs(_sum - 1) < 1e-9, f"The probabilities in a row must add up to 1. Yours add up to {_sum:.4g}. total should be sum(row.values()), and each entry should be count / total."
assert _p == {"b": 0.5, "c": 0.25, "d": 0.25}, f"For counts {{'b': 2, 'c': 1, 'd': 1}} the answer is {{'b': 0.5, 'c': 0.25, 'd': 0.25}}. You returned {_p!r}."
assert to_probs({}) == {}, "An empty row should give an empty dict, with no division at all."
</script>
<div data-hint>The total is every count in the row added up: <code>sum(row.values())</code>.</div>
<div data-hint>Each probability is <code>count / total</code>.</div>
</py-cell>

### Step 3: the loop that writes

The loop is ordinary code, and it does not know what kind of model it drives. It is handed a function, `model`, and asks it one thing: here are the tokens so far, what are the probabilities? Two helpers are given. `sample` picks a token at random, weighted by the probabilities. `count_model` puts your table behind that interface.

<catch-up id="generate-loop">

In this lesson: the loop is the same whether the model is a count table or a neural network. Only the thing it calls changes.

</catch-up>

<py-cell id="s3-loop" title="Step 3 · generate" needs="s1-count,s2-probs">
<script type="text/x-python" data-part="starter">
import random

def sample(probs, rng):
    # Lay the probabilities end to end from 0 to 1 and see where a random number lands.
    r = rng.random()
    for token, p in probs.items():
        r -= p
        if r < 0:
            return token
    return token

def count_model(tokens):
    # Tokens so far in, probabilities for the next token out.
    return to_probs(table.get(tokens[-1], {}))   # this model looks ONE word back

def generate(model, tokens, max_new=15, seed=1):
    rng = random.Random(seed)
    tokens = list(tokens)                        # work on a copy
    for _ in range(max_new):
        probs = ____                             # ask the model: ALL the tokens so far go in
        if not probs:                            # the model has no row for this: stop
            break
        token = ____                             # pick one, weighted by the probabilities
        ____                                     # add it to the end of the text
    return tokens

for seed in [1, 2, 3]:
    print(" ".join(generate(count_model, ["once"], seed=seed)))
</script>
<script type="text/x-python" data-part="solution">
import random

def sample(probs, rng):
    # Lay the probabilities end to end from 0 to 1 and see where a random number lands.
    r = rng.random()
    for token, p in probs.items():
        r -= p
        if r < 0:
            return token
    return token

def count_model(tokens):
    # Tokens so far in, probabilities for the next token out.
    return to_probs(table.get(tokens[-1], {}))   # this model looks ONE word back

def generate(model, tokens, max_new=15, seed=1):
    rng = random.Random(seed)
    tokens = list(tokens)                        # work on a copy
    for _ in range(max_new):
        probs = model(tokens)                    # ask the model: ALL the tokens so far go in
        if not probs:                            # the model has no row for this: stop
            break
        token = sample(probs, rng)               # pick one, weighted by the probabilities
        tokens.append(token)                     # add it to the end of the text
    return tokens

for seed in [1, 2, 3]:
    print(" ".join(generate(count_model, ["once"], seed=seed)))
</script>
<script type="text/x-python" data-part="check">
_calls = []
def _spy(tokens):
    _calls.append(tokens if isinstance(tokens, str) else list(tokens))
    return {"x": 1.0}
_start = ["p", "q"]
_out = generate(_spy, _start, max_new=3)
assert _calls, "generate never called the model it was given. The first gap is model(tokens): the loop must work with ANY model, not only count_model."
assert _calls[0] == ["p", "q"], f"The model must get ALL the tokens so far, as a list. On the first call it got {_calls[0]!r}. Pass the whole list: model(tokens)."
assert _start == ["p", "q"], "generate changed the list it was given. Keep the line tokens = list(tokens)."
assert isinstance(_out, list) and len(_out) > 2, "The text never grew. After picking a token, add it to the end: tokens.append(token)."
assert all(isinstance(_t, str) for _t in _out), f"The list should hold tokens, which are strings. Yours ends with {_out[-1]!r}. Append the picked token, not probs."
assert _calls == [["p", "q"], ["p", "q", "x"], ["p", "q", "x", "x"]], f"With max_new=3 the model should be called 3 times, each time with one more token. It was called with {_calls!r}."

def _coin(tokens):
    return {"h": 0.9, "t": 0.1}
_c = generate(_coin, ["h"], max_new=300, seed=5)
assert generate(_coin, ["h"], max_new=300, seed=5) == _c, "The same seed must give the same text, and two runs with seed 5 differed. Pick with sample(probs, rng), using the rng made at the top of generate, not the random module."
assert len({tuple(generate(_coin, ["h"], max_new=300, seed=_s)) for _s in range(12)}) > 1, "Twelve different seeds all gave the same text, so nothing random is happening. You always took the top token. Pick with sample(probs, rng)."

def _toy(tokens):
    return {"a": {"b": 1.0}, "b": {"a": 0.5, "c": 0.5}}.get(tokens[-1], {})
_g = generate(_toy, ["a"], max_new=60, seed=3)
assert _g[-1] == "c", f"This test model has no row for 'c', so the text must stop there. Yours ended with {_g[-1]!r} after {len(_g)} tokens. Keep the two lines that break when probs is empty."

_heads = _c.count("h")
assert _heads > 240, f"A model that says h 90% and t 10% should give about 270 h in 300 picks. You got {_heads}. Every token was picked with the same chance. Use sample(probs, rng), which weights by probability."
</script>
<div data-hint>The model is the function <code>model</code> that was passed in. Call it with the whole list: <code>model(tokens)</code>.</div>
<div data-hint>The picker is given above: <code>sample(probs, rng)</code>.</div>
<div data-hint>A list grows with <code>tokens.append(token)</code>.</div>
</py-cell>

Three seeds, three texts. A seed fixes the random picks, so the same seed always gives the same text. The first is the one from the Predict question.

### Step 4: look further back, and measure

Now the table looks `k` words back, so its rows are keyed on a tuple of `k` words. The cell then measures rows seen against rows possible, on your text.

<py-cell id="s4-context" title="Step 4 · k words back" needs="s1-count,s2-probs,s3-loop">
<script type="text/x-python" data-part="starter">
def count_next(words, k=1):
    table = {}                                   # (k words) -> {next word: how many times}
    for i in range(len(words) - k):
        context = ____                           # the k words that start at position i, as a tuple
        nxt = words[i + k]                       # the word right after them
        row = table.setdefault(context, {})
        row[nxt] = row.get(nxt, 0) + 1
    return table

def make_model(table, k):
    def model(tokens):
        return to_probs(table.get(tuple(tokens[-k:]), {}))   # look k words back
    return model

V = len(set(words))                              # how many different words the text has
print(len(words), "words,", V, "different")
print(f"{'k':>2} {'rows seen':>10} {'rows possible':>14}")
for k in [1, 2, 3, 4]:
    t = count_next(words, k)
    possible = ____                              # any of the V words, in each of the k places
    print(f"{k:>2} {len(t):>10} {possible:>14,}")
    print("      ", " ".join(generate(make_model(t, k), words[:k], max_new=14, seed=2)))
</script>
<script type="text/x-python" data-part="solution">
def count_next(words, k=1):
    table = {}                                   # (k words) -> {next word: how many times}
    for i in range(len(words) - k):
        context = tuple(words[i:i + k])          # the k words that start at position i, as a tuple
        nxt = words[i + k]                       # the word right after them
        row = table.setdefault(context, {})
        row[nxt] = row.get(nxt, 0) + 1
    return table

def make_model(table, k):
    def model(tokens):
        return to_probs(table.get(tuple(tokens[-k:]), {}))   # look k words back
    return model

V = len(set(words))                              # how many different words the text has
print(len(words), "words,", V, "different")
print(f"{'k':>2} {'rows seen':>10} {'rows possible':>14}")
for k in [1, 2, 3, 4]:
    t = count_next(words, k)
    possible = V ** k                            # any of the V words, in each of the k places
    print(f"{k:>2} {len(t):>10} {possible:>14,}")
    print("      ", " ".join(generate(make_model(t, k), words[:k], max_new=14, seed=2)))
</script>
<script type="text/x-python" data-part="check">
_w = "a b a b a c".split()
_t1 = count_next(_w, 1)
assert _t1, "count_next returned an empty table."
assert all(isinstance(_key, tuple) for _key in _t1), f"Every row must be keyed on a tuple of k words, also when k is 1. Your keys are {list(_t1)!r}. Use tuple(words[i:i + k]). words[i] alone is a string."
assert _t1 == {("a",): {"b": 2, "c": 1}, ("b",): {"a": 2}}, f"With k=1, 'a b a b a c' should give {{('a',): {{'b': 2, 'c': 1}}, ('b',): {{'a': 2}}}}. You returned {_t1!r}."
_t2 = count_next(_w, 2)
assert _t2 == {("a", "b"): {"a": 2}, ("b", "a"): {"b": 1, "c": 1}}, f"With k=2 the contexts are ('a', 'b') and ('b', 'a'). You returned {_t2!r}. The slice must start at i and hold k words: words[i:i + k]."
assert possible != V * 4, f"possible is {possible}, which is V times k. Each of the k places can hold any of the V words, so the choices multiply: V * V * V * V for k = 4. In Python that is V ** k."
assert possible == V ** 4, f"After the loop, k is 4 and possible should be V ** 4 = {V ** 4:,}. Yours is {possible!r}."
</script>
<div data-hint>A slice gives the k words: <code>words[i:i + k]</code>. A list cannot be a dict key, so wrap it: <code>tuple(...)</code>.</div>
<div data-hint>Two places can hold V × V different pairs. Three places, V × V × V. For k places: <code>V ** k</code>.</div>
</py-cell>

On the story as given, rows seen go 33, 56, 68, 76 while rows possible go 33, 1,089, 35,937, 1,185,921.

Now read the sample under each row. At `k = 1` it wanders. At `k = 2` ours ended `tom loved the red`, and in the story the red ball was Lily's. At `k = 3` and `k = 4` the sample is correct, because it *is* the story: most rows hold a single next word, so the table recites.

A table has two settings. It forgets too much, or it copies.

## Break it

People say an LLM looks its answers up, or searches the text it was trained on. Each experiment tests one. (A third claim, that it is a program with rules about language, is tested at the top of Go deeper.)

<break-it id="b1">

**Experiment 1: "It looks the answer up."** Nobody wrote this before, because the name is made up: `Zorblat loved the red boat. One day Zorblat went to the park with the red`. In your story, `red` is always followed by `ball`.

<predict-q id="b1-p" kind="choice">

The cell asks your count tables. The box under it asks the network (press **Load the model** if it shows that button). What will the network put on top?

- ` ball`: that is what follows "the red" most often in stories
- <span data-correct>` boat`</span>
- Nothing: it has never seen `Zorblat`, so it has no answer
- An error

</predict-q>

<py-cell id="b1-cell" needs="s1-count,s2-probs,s3-loop,s4-context">
<script type="text/x-python" data-part="starter">
new = tokenize("Zorblat loved the red boat. One day Zorblat went to the park with the red")
for k in [1, 3, 7, 8, len(new)]:
    model = make_model(count_next(words, k), k)
    print(f"table that looks {k:>2} back:", model(new) or "no row. Nothing to say.")
</script>
</py-cell>

<model-play id="mp-b1" prompt="Zorblat loved the red boat. One day Zorblat went to the park with the red"></model-play>

<div slot="why">

**The tables say `ball`, or nothing.** Looking 1, 3 or 7 words back, the table finds a row and answers `ball`, 100%: the boat is further back than it can see. Looking 8 words back, the context includes `zorblat`, no such row exists, and the table is silent.

**The network says ` boat`, at about 62%.** Now delete the first sentence in the box, so that it starts at `One day`. ` boat` vanishes and ` ball` goes to the top, at about 25%. So the network used the first sentence, in a text it has certainly never seen.

Giving a sensible answer for input you were never shown is called [[generalisation|generalization]]. A table cannot do it.

A cache returns the stored answer or a miss. A model has no miss: it always answers, and nothing in the answer says whether the input was familiar.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="A common mistake, crossed out: the model looks the answer up. The right version: it computes a probability for every token, also for text nobody wrote before.">
  <text x="14" y="38" font-size="23">the model looks the answer up</text>
  <path class="ink no" d="M8 33 L330 25"/>
  <text x="344" y="38" font-size="18" class="soft">no</text>
  <path class="ink" d="M44 52 L44 78 M37 70 L44 80 L51 70"/>
  <text x="14" y="112" font-size="23">it computes a probability for every token</text>
  <path class="ink hl" d="M12 122 Q200 130 420 120"/>
  <text x="14" y="142" font-size="16" class="soft">also for text nobody wrote before</text>
</svg>
</figure>

<break-it id="b2">

**Experiment 2: "It searches its training text."** The story says `Tom loved the blue kite`. The cell asks the table that looks two words back to continue `tom loved`, with 20 seeds, and checks whether each answer is in the story.

<predict-q id="b2-p" kind="choice">

Will any of the 20 answers say something the story never said?

- No: it can only give back what is in its text
- <span data-correct>Yes, several of them</span>
- All 20
- It stops with an error when it is not sure

</predict-q>

<py-cell id="b2-cell" needs="s1-count,s2-probs,s3-loop,s4-context">
<script type="text/x-python" data-part="starter">
model = make_model(count_next(words, 2), 2)
story = " ".join(words)

answers = {}
for seed in range(1, 21):
    sentence = " ".join(generate(model, ["tom", "loved"], max_new=4, seed=seed))
    answers[sentence] = answers.get(sentence, 0) + 1

for sentence, times in answers.items():
    print(f"{times:>2} times: {sentence:26} in the story: {sentence in story}")
</script>
</py-cell>

<div slot="why">

**6 of the 20 said `tom loved the red ball .`** The story never says that. It is fluent, confident and, by the story, false. Every pair of neighbours in it is real, and the table joined pieces that were never together.

A search engine returns documents that exist, and shows you where. A language model returns a likely next token, again and again. No document stands behind what it writes, so it has nothing to cite. Fluent text that no source supports is called a [[hallucination]]. It is made by the same steps as a correct answer. Nothing in the model broke.

Products that show sources run a real search first and paste the results into the prompt. You build that in [module 9](#/map).

</div>
</break-it>

## In real models

Every language model you will use is the thing you just built, with the table replaced. What lasts:

- **The interface is the same at every size.** Tokens in, one probability per token out, and a loop around it. That was true of the count tables used in speech recognition decades ago, and it is true of the largest model today.
- **An LLM is a function with learned parameters.** It is not a database of its training text, not a search engine and not a set of hand-written rules: the parameters were set by a training program, not typed. It answers for inputs it never saw, and it can be fluently wrong.
- **A copy of the training text is not inside it.** The stories the tiny network was trained on are a text file of 1.92 GB. The network file your browser downloaded is 17 MB, under a hundredth of that.
- **"Large" is a count of parameters, and the number keeps moving.** For an open model you can count them yourself. Anthropic and OpenAI publish no number for their closed models.
- **A product is more than its model.** A chat app can add a search step, tools and fixed instructions around the model. Anthropic's API, for example, lists web search as a tool a model can be given. <claim-tag kind="documented"></claim-tag> A citation you can trust comes from a search step in that software, not from the model's memory. <claim-tag kind="inferred"></claim-tag>
- **Count tables did not die.** They are small, fast and easy to inspect, and they still turn up where that matters. Go deeper has two current examples.

<right-now checked="2026-12-25">

**How many parameters**

| Model | Parameters | Weights |
|---|---|---|
| TinyStories-3M (in this page) | 8,278,400 by our count from its published config. Its name says 3M, and its model card states no number. | open |
| SmolLM2-135M | 134,515,008 in its files (Hugging Face's total, from the file metadata). Its maker's card says 135M. | open |
| DeepSeek-V4.1-Flash-1214 | about 763 billion in its files (Hugging Face's total). DeepSeek's card for the base model states "552B backbone parameters" and a separate memory of "196B parameters". | open |
| Kimi K3.1 Pro | about 2.8 trillion, stated by its maker in the model card | open |
| Claude Fable 5.2 | not public | closed |
| GPT-6.3 Astra | not public | closed |

Two kinds of number are in this table: one the maker states in its model card, and one that Hugging Face computes from the weight files. Each row says which. <claim-tag kind="documented"></claim-tag> Anthropic's and OpenAI's model pages give prices, context sizes and cutoff dates, and no parameter count. <claim-tag kind="not-public"></claim-tag> Any number you read for a closed model is someone's estimate.

Kimi K3.1 Pro has about 340,000 times the parameters of the network in this page.

**How big the table would have to be**

The network in this page knows 50,257 different tokens. That set is called its vocabulary. A count table over that vocabulary, looking only 3 tokens back, would have 50,257 × 50,257 × 50,257 possible rows. That is about 127 trillion. The network replaces it with 8 million numbers, and the page feeds it up to 256 tokens of context, not 3.

**How big the reading window is**

Claude Fable 5.2 reads up to 1 million tokens. <claim-tag kind="documented"></claim-tag>

Sources: [TinyStories-3M](https://huggingface.co/roneneldan/TinyStories-3M) · [SmolLM2-135M](https://huggingface.co/HuggingFaceTB/SmolLM2-135M) · [DeepSeek-V4.1-Flash-1214](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214) · [DeepSeek-V4.1-Flash, base card](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash) · [Kimi-K3.1-Pro](https://huggingface.co/moonshotai/Kimi-K3.1-Pro) · [Anthropic: models overview](https://platform.claude.com/docs/en/models/overview) · [OpenAI: models](https://developers.openai.com/api/docs/models)

</right-now>

One team had a count table in production, in a keyboard with over a billion installs, and built a small neural network to take its place. Read the problem and write what you would do before you open the answer.

<wild-card id="gboard-ngram-to-neural" ask></wild-card>

**What to do with this as an engineer**

1. When a model gives a wrong answer, do not look for the record it fetched. There is none. Ask what text went in, and what a likely continuation of that text is.
2. If the answer must come from a source, fetch the source yourself and put it in the text you send. Do not ask the model to recall it.
3. To change what a model does, change its input or change its parameters. There is no line of code to patch.
4. A model answers for any input, familiar or not, and the answer looks the same either way. Test on the inputs your users will really send.

Two questions this lesson leaves open are the next two lessons. How do the parameters get their values? That is [Training against inference](#/l/0-start/training-vs-inference). And why does a chat model answer your question, where the tiny model only continues your text? That is [Base, chat and reasoning models](#/l/0-start/kinds-of-models).

## Go deeper

### One more experiment: "it is a program with rules about language"

Break it tested two things people say about an LLM. This is the third. You want the functions you wrote in Code along to produce Hindi instead of English.

<predict-q id="d-rules-p" kind="number" answer="0">

How many lines of those functions have to change? Type a number.

<div slot="reveal">

**None.** The cell below hands the same functions a Hindi text.

</div>
</predict-q>

<py-cell id="d-rules" title="Experiment · other text, same code" needs="s1-count,s2-probs,s3-loop,s4-context">
<script type="text/x-python" data-part="starter">
HINDI = "एक समय की बात है एक छोटी लड़की थी । लड़की को लाल गेंद पसंद थी । एक समय की बात है एक छोटा लड़का था । लड़के को नीली पतंग पसंद थी ।"
CODE = "for i in range ( 10 ) : print ( i ) for j in range ( 5 ) : print ( j * 2 ) for i in range ( 3 ) : total = total + i"

text = HINDI
# Second run: remove the # from the next line.
# text = CODE

w = tokenize(text)
model = make_model(count_next(w, 1), 1)
for seed in [2, 5, 6]:
    print(" ".join(generate(model, w[:1], max_new=14, seed=seed)))
</script>
</py-cell>

The same functions wrote Hindi. Remove the `#` and run again: now they write something shaped like Python.

Search your code for the word `the`, or for any rule of grammar. There is none. Your program is under forty lines that know nothing about any language. All the behaviour is in the table, which came from the text.

An LLM is the same, with parameters in place of the table. People wrote its code, but that code is fixed arithmetic with no rule about language in it. The numbers decide what it writes, and they came from text. So you cannot fix a wrong answer by editing the line that produced it: no such line exists. You change the text you send, or you change the numbers by training.

It is like a rules engine whose rules are stored as data. The comparison stops at reading them: nobody can open an LLM's parameters and read off a rule.

### A model with one parameter, written by hand

The core said that a network is a function with parameters. Here is the smallest model of that kind, so that you can hold one in your hand. Leave language for a moment. The text is `1 2 3 4 5 6 7 8 9 10`. A count table learns it perfectly and is lost at `41`.

<py-cell id="d0-function" title="Exercise · a model with one parameter" needs="s1-count,s2-probs,s3-loop,s4-context" trace>
<script type="text/x-python" data-part="starter">
def step_model(tokens, params):
    # A model that is a function, not a table. It has ONE parameter: params["step"].
    last = int(tokens[-1])
    return {____: 1.0}                   # the next token, as a string, with probability 1

numbers = "1 2 3 4 5 6 7 8 9 10".split()
table_10 = count_next(numbers, 1)
table_model = make_model(table_10, 1)

params = {"step": 1}                     # second run: change 1 to 5
def function_model(tokens):
    return step_model(tokens, params)

print("table,    from 7: ", generate(table_model, ["7"], max_new=5))
print("table,    from 41:", generate(table_model, ["41"], max_new=5))
print("function, from 41:", generate(function_model, ["41"], max_new=5))
print("numbers stored: table", sum(len(row) for row in table_10.values()), "· function", len(params))
</script>
<script type="text/x-python" data-part="solution">
def step_model(tokens, params):
    # A model that is a function, not a table. It has ONE parameter: params["step"].
    last = int(tokens[-1])
    return {str(last + params["step"]): 1.0}     # the next token, as a string, with probability 1

numbers = "1 2 3 4 5 6 7 8 9 10".split()
table_10 = count_next(numbers, 1)
table_model = make_model(table_10, 1)

params = {"step": 1}                     # second run: change 1 to 5
def function_model(tokens):
    return step_model(tokens, params)

print("table,    from 7: ", generate(table_model, ["7"], max_new=5))
print("table,    from 41:", generate(table_model, ["41"], max_new=5))
print("function, from 41:", generate(function_model, ["41"], max_new=5))
print("numbers stored: table", sum(len(row) for row in table_10.values()), "· function", len(params))
</script>
<script type="text/x-python" data-part="check">
_one = step_model(["7"], {"step": 1})
assert isinstance(_one, dict) and len(_one) == 1, f"step_model should return a dict with one entry, such as {{'8': 1.0}}. You returned {_one!r}."
_key = next(iter(_one))
assert isinstance(_key, str), f"Tokens are strings, so that the loop can feed them back in. Your next token is the number {_key!r}. Wrap it: str(...)."
assert _one == {"8": 1.0}, f"After '7' with step 1 the next token is '8'. You returned {_one!r}. Add the step to last, then turn the sum into a string."
_three = step_model(["7"], {"step": 3})
assert _three != {"8": 1.0}, "With step 3 you still answered '8'. The 1 is written into your code. Read it from the parameter instead: params['step']."
assert _three == {"10": 1.0}, f"After '7' with step 3 the next token is '10'. You returned {_three!r}."
assert step_model(["41", "99"], {"step": 1}) == {"100": 1.0}, "The model should continue from the LAST token: after ['41', '99'] comes '100'."
</script>
<div data-hint>The next number is <code>last + params["step"]</code>.</div>
<div data-hint>Tokens are strings: <code>str(last + params["step"])</code>.</div>
</py-cell>

The table stores 9 numbers and stops at `10`. The function stores one and never stops: `41 42 43 44 45 46`, a row no text ever showed it.

Now change `"step": 1` to `"step": 5` and run again. No code changed, only a number, and the model counts in fives. That number is a parameter. The code says how to compute. The parameter decides what comes out.

Press **Step through**, drag the slider to step 11, then press **Next** a few times and watch `tokens`. `step_model` is called five times, each time with the whole list, one token longer. It keeps nothing between calls.

**Where this toy misleads.** Two things here came from you. The rule `last + step` is your own knowledge of counting, and the parameter only adjusts it. And you typed the parameter. A real LLM has neither. People write its code, but that code holds no rule about language: it is fixed arithmetic that runs the same for any text. Everything the model can do is in its parameters, millions to trillions of them, and a training program set every one from text. That is [the next lesson](#/l/0-start/training-vs-inference). Harder exercise 5 below makes the difference concrete: try to write, by hand, a function that continues the story.

### The names for what you built

Your table has a standard name. A run of n words in a row is an **[[n-gram]]**: two words are a bigram, three a trigram. A model that predicts the next word from the n − 1 words before it is called an n-gram model. So your `k = 1` table is a bigram model and your `k = 2` table is a trigram model: `k` is n − 1.

| In this lesson | In textbooks | It looks back |
|---|---|---|
| `count_next(words, 1)` | bigram model | 1 word |
| `count_next(words, 2)` | trigram model | 2 words |
| `count_next(words, 3)` | 4-gram model | 3 words |

The decision to look at only the last few words also has a name, the **Markov assumption**. In the textbook's words, such models "assume we can predict the probability of some future unit without looking too far into the past". The text you count in is called the **corpus**, or the training text.

The definitions and numbers in this section are from chapter 3 of Jurafsky and Martin's [Speech and Language Processing](https://web.stanford.edu/~jurafsky/slp3/3.pdf) (draft of 19 August 2026), which is free online.

### Why a count divided by a total is the right number

You divided because it seemed natural. There is a better reason, and it takes four small steps.

1. Take the row for `little`: `girl` 3 times, `boy` 3 times.
2. Suppose the model said `girl` has probability p and `boy` has 1 − p. How likely would it then be to see exactly the six words the story has after `little`? Each `girl` contributes a factor p, and each `boy` a factor 1 − p. So the answer is p × p × p × (1 − p) × (1 − p) × (1 − p).
3. Try some values. With p = 0.5 this is 0.0156. With p = 0.6 it is 0.0138. With p = 0.9 it is 0.0007.
4. The largest value is at p = 0.5, which is 3 ÷ 6: the count over the total.

This holds for any row. The probabilities that make the training text most likely are the counts divided by the row total. The method is called maximum likelihood estimation, and the textbook states the result in one sentence: "getting counts from a corpus, and normalizing the counts so that they lie between 0 and 1". **Normalizing** is the word for dividing by the total so that a row adds up to 1.

Keep the idea. In [the next lesson](#/l/0-start/training-vs-inference) and in module 1, "make the training text more likely" is exactly what training a neural network does. For a count table the best answer can be computed in one pass. For a network it has to be approached step by step.

### Zeros, and the two usual repairs

The count model's weakness is the number 0. A word that never followed `the` in your text gets probability 0 for ever, however reasonable it is. The textbook's example: a corpus may contain `ruby` and `slippers` and just happen never to contain `ruby slippers`.

**Repair 1: smoothing.** Pretend you saw every possible next word once more than you did. This is called add-one smoothing. Take the row for `the` in the story:

| | count | plain | add one |
|---|---|---|---|
| `little` | 4 | 4 ÷ 11 = 36% | 5 ÷ 44 = 11% |
| `park` | 3 | 3 ÷ 11 = 27% | 4 ÷ 44 = 9% |
| each of the 29 words never seen after `the` | 0 | 0% | 1 ÷ 44 = 2.3% |

The new total is 44 because 33 was added to 11: one extra sighting for each of the 33 words. Now look at what happened. The 29 unseen words together hold 29 ÷ 44, which is 66% of the row. Two thirds of the probability went to words with no evidence at all. The textbook says the same of its own example: "too much probability mass is moved to all the zeros". Add-one is simple and usually too blunt.

**Repair 2: back-off.** When the long context has no row, use a shorter one. Build it:

<py-cell id="d1-backoff" title="Exercise · back off to a shorter context" needs="s1-count,s2-probs,s3-loop,s4-context">
<script type="text/x-python" data-part="starter">
def backoff_model(tables):
    # tables is {k: the table that looks k words back}. Try the longest context first.
    def model(tokens):
        for k in sorted(tables, reverse=True):
            row = tables[k].get(____)            # the row for the last k tokens, if there is one
            if row:
                return to_probs(row)             # answer from the longest context that has a row
        return {}                                # not even the last word is known
    return model

tables = {k: count_next(words, k) for k in [1, 2, 3]}
model = backoff_model(tables)
new = tokenize("Zorblat loved the red boat. One day Zorblat went to the park with the red")
print("the new sentence:", model(new))
print(" ".join(generate(model, ["zorblat", "saw", "the"], max_new=12, seed=4)))
</script>
<script type="text/x-python" data-part="solution">
def backoff_model(tables):
    # tables is {k: the table that looks k words back}. Try the longest context first.
    def model(tokens):
        for k in sorted(tables, reverse=True):
            row = tables[k].get(tuple(tokens[-k:]))   # the row for the last k tokens, if there is one
            if row:
                return to_probs(row)             # answer from the longest context that has a row
        return {}                                # not even the last word is known
    return model

tables = {k: count_next(words, k) for k in [1, 2, 3]}
model = backoff_model(tables)
new = tokenize("Zorblat loved the red boat. One day Zorblat went to the park with the red")
print("the new sentence:", model(new))
print(" ".join(generate(model, ["zorblat", "saw", "the"], max_new=12, seed=4)))
</script>
<script type="text/x-python" data-part="check">
_w = "a b c a b d a c".split()
_m = backoff_model({1: count_next(_w, 1), 2: count_next(_w, 2)})
assert _m(["a", "b"]) == {"c": 0.5, "d": 0.5}, f"After ['a', 'b'] the two-word table has a row: c once, d once. You returned {_m(['a', 'b'])!r}. Look up tuple(tokens[-k:])."
assert _m(["c", "a"]) == {"b": 1.0}, f"After ['c', 'a'] the two-word table has a row, b once, so the answer is {{'b': 1.0}}. You returned {_m(['c', 'a'])!r}. If you got b 0.67 and c 0.33, you always looked up the last ONE token: use tokens[-k:], not tokens[-1:]."
assert _m(["x", "b"]) == {"c": 0.5, "d": 0.5}, f"('x', 'b') was never seen, so the model should back off to the one-word row for b. You returned {_m(['x', 'b'])!r}."
assert _m(["q"]) == {}, "A word that is in no table should give an empty dict."
assert _m(["b"]) == {"c": 0.5, "d": 0.5}, "With only one token so far, the two-word table cannot match, and the one-word table should answer."
</script>
<div data-hint>The key has the same shape as in <code>make_model</code>: the last k tokens, as a tuple.</div>
<div data-hint><code>tuple(tokens[-k:])</code></div>
</py-cell>

The model now answers for the Zorblat sentence. It still says `ball`. Back-off removes the silence, and it does nothing about the other half of the problem: the table still cannot use what it read eight words ago.

### The blow-up, with real numbers

A table that looks k tokens back over a vocabulary of V tokens has V to the power k possible rows. Each row has V cells, one for each possible next token. Those cells are the table's parameters: the numbers it would have to store.

Try it on a real corpus before you read the table.

<predict-q id="p-shakespeare" kind="choice">

Shakespeare's complete works: 884,647 words, 29,066 different ones. A table that looks two words back has 29,066 × 29,066 possible rows, about 845 million. At most, what share of them can all of Shakespeare fill?

- All of them
- About half
- About 10%
- <span data-correct>About 0.1%</span>

<div slot="reveal">

**About 0.1%.** A row is filled only where its two words occur in the text, and the text has 884,647 places. 884,647 ÷ 845 million is 0.1%.

The numbers are from Jurafsky and Martin's textbook, which calls such tables "ridiculously sparse" (sparse means mostly empty). And this table looks only two words back. The models you use read up to a million tokens back.

</div>
</predict-q>

For Shakespeare the textbook gives V = 29,066 and a corpus of 884,647 words. From those:

| Looks back | Possible rows | Could be filled, at most |
|---|---|---|
| 1 word | 29,066 | all of them |
| 2 words | about 845 million | 0.1% |
| 3 words | about 24.6 trillion | 0.000004% |

The last column is the corpus size divided by the number of rows, because every filled row needs at least one place in the text. The textbook counts cells: "There are V² = 844,000,000 possible bigrams alone, and the number of possible 4-grams is V⁴ = 7 × 10¹⁷." (The exact product 29,066 × 29,066 is 844,832,356, which this lesson rounds to 845 million.)

Two things follow, and the textbook names them as the two problems neural models solve: "(1) the number of parameters increases exponentially as the n-gram order increases, and (2) n-grams have no way to generalize from training examples to test set examples unless they use identical words."

You met the first in step 4. The second is the subject of the next section.

### What "generalise" needs: similar words must share

The count table treats every word as unrelated to every other. `red` and `blue` are as different to it as `red` and `went`. So what it learns about `the red` is useless for `the blue`, and it has never heard of `green`.

Suppose the model were told which words are alike. Then rows could be shared. Build that:

<py-cell id="d2-shared" title="Exercise · rows shared between similar words" needs="s1-count,s2-probs,s3-loop,s4-context">
<script type="text/x-python" data-part="starter">
CLASSES = {"red": "COLOUR", "blue": "COLOUR", "green": "COLOUR",
           "ball": "TOY", "kite": "TOY", "boat": "TOY",
           "lily": "NAME", "tom": "NAME"}

def as_classes(tokens, classes):
    # Replace each word by its class. A word without a class stands for itself.
    return tuple(____ for w in tokens)

def count_next_shared(words, k, classes):
    table = {}
    for i in range(len(words) - k):
        context = as_classes(words[i:i + k], classes)    # rows are keyed on classes now
        nxt = words[i + k]
        row = table.setdefault(context, {})
        row[nxt] = row.get(nxt, 0) + 1
    return table

def make_shared_model(table, k, classes):
    def model(tokens):
        return to_probs(table.get(as_classes(tokens[-k:], classes), {}))
    return model

plain = make_model(count_next(words, 2), 2)
shared = make_shared_model(count_next_shared(words, 2, CLASSES), 2, CLASSES)
for prompt in ["the red", "the blue", "the green"]:
    t = tokenize(prompt)
    print(f"{prompt:10} plain: {str(plain(t) or 'no row'):16} shared: {shared(t)}")
print("rows:", len(count_next(words, 2)), "plain,", len(count_next_shared(words, 2, CLASSES)), "shared")
</script>
<script type="text/x-python" data-part="solution">
CLASSES = {"red": "COLOUR", "blue": "COLOUR", "green": "COLOUR",
           "ball": "TOY", "kite": "TOY", "boat": "TOY",
           "lily": "NAME", "tom": "NAME"}

def as_classes(tokens, classes):
    # Replace each word by its class. A word without a class stands for itself.
    return tuple(classes.get(w, w) for w in tokens)

def count_next_shared(words, k, classes):
    table = {}
    for i in range(len(words) - k):
        context = as_classes(words[i:i + k], classes)    # rows are keyed on classes now
        nxt = words[i + k]
        row = table.setdefault(context, {})
        row[nxt] = row.get(nxt, 0) + 1
    return table

def make_shared_model(table, k, classes):
    def model(tokens):
        return to_probs(table.get(as_classes(tokens[-k:], classes), {}))
    return model

plain = make_model(count_next(words, 2), 2)
shared = make_shared_model(count_next_shared(words, 2, CLASSES), 2, CLASSES)
for prompt in ["the red", "the blue", "the green"]:
    t = tokenize(prompt)
    print(f"{prompt:10} plain: {str(plain(t) or 'no row'):16} shared: {shared(t)}")
print("rows:", len(count_next(words, 2)), "plain,", len(count_next_shared(words, 2, CLASSES)), "shared")
</script>
<script type="text/x-python" data-part="check">
_cls = {"x": "L", "y": "L"}
_got = as_classes(["x", "q", "y"], _cls)
assert isinstance(_got, tuple), "as_classes should return a tuple, so that it can be a dict key."
assert _got != ("L", None, "L"), "The word 'q' has no class and became None. A word without a class must stand for itself: classes.get(w, w)."
assert _got == ("L", "q", "L"), f"as_classes(['x', 'q', 'y']) should be ('L', 'q', 'L'). You returned {_got!r}."
_t = count_next_shared("x a y b".split(), 1, _cls)
assert _t == {("L",): {"a": 1, "b": 1}, ("a",): {"y": 1}}, f"x and y are both class L, so they should share one row holding a and b. You returned {_t!r}."
_m = make_shared_model(_t, 1, _cls)
assert _m(["y"]) == {"a": 0.5, "b": 0.5}, "After y the shared model should offer a and b, each 0.5, because x and y share a row."
</script>
<div data-hint><code>classes.get(w, w)</code> gives the class if the word has one, and the word itself if it has none.</div>
</py-cell>

The plain table has no row for `the green`. The shared table answers `ball` 50%, `kite` 50%, for a word that is nowhere in the story. It was only told that green is a colour. It also needs fewer rows.

It also now gives `kite` 50% after `the red`, although the story has no red kite. That is the price. Sharing lets a model answer for unseen rows, and the same sharing lets it say things its text never said. Generalising and making things up are one mechanism, seen from two sides.

In your exercise the classes were typed by hand, eight words in a dict. A neural network is not told which words are alike. It learns that, as part of learning to predict. The textbook's one-line summary: neural models "project words into a continuous space in which words with similar contexts have similar representations". Those representations are called [[embeddings|embedding]], and you build them in module 2.

### Shannon did this in 1948, with a book

Early published samples from a model of this kind are in Claude Shannon's 1948 paper [A Mathematical Theory of Communication](https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf). He built "approximations to English" of increasing order and printed a sample of each. His "second-order word approximation", in which "the word transition probabilities are correct but no further structure is included", is your `k = 1` table:

> THE HEAD AND IN FRONTAL ATTACK ON AN ENGLISH WRITER THAT THE CHARACTER OF THIS POINT IS THEREFORE ANOTHER METHOD FOR THE LETTERS THAT THE TIME OF WHO EVER TOLD THE PROBLEM FOR AN UNEXPECTED.

Compare it with your own output. It has the same quality: each pair fits and the whole wanders.

He had no computer for this. His method: "one opens a book at random and selects a letter at random on the page. This letter is recorded. The book is then opened to another page and one reads until this letter is encountered. The succeeding letter is then recorded." He did the same with words. That is sampling from the count table without ever building it: a random place where the current word occurs, and the word after it. Harder exercise 3 below asks you to write it.

He also met the wall from step 4. Going one order higher was possible in principle, "but the labor involved becomes enormous at the next stage."

Three years later, in [Prediction and Entropy of Printed English](https://www.princeton.edu/~wbialek/rome/refs/shannon_51.pdf) (January 1951), he turned the question round and used people as the model. A person saw a text up to some point and had to guess the next letter. In one run of 129 letters, "89 or 69% were guessed correctly". His explanation: "anyone speaking a language possesses, implicitly, an enormous knowledge of the statistics of the language." A person generalises. The table does not. An LLM is an attempt to put that kind of knowledge into a function.

### Is an LLM "just autocomplete"?

You will hear this, and after this lesson you can say which part is true.

**The interface is autocomplete.** The model returns a probability for every next token, and a loop picks. That is all it does, at any size. The textbook says large language models "are built just by training them to predict words".

**The inside is not a table of what usually follows.** You tested this in experiment 1. With the same last seven words, the network changed its answer from ` ball` to ` boat` because of a sentence further back, in a text it had never seen. No table of counts can do that, however large.

The textbook's claim for what follows from this is that such models "learn an enormous amount about language solely from being trained to predict upcoming words". What exactly is learned inside is an open research question, and module 15 is about how people study it.

So "just autocomplete" describes the output correctly and says nothing about the function that produces it. This lesson gives you no grounds for either larger claim, that the model "understands" or that it "only copies". The second one you can now refute for a specific case: your count table at `k = 4` copies, and the network in experiment 1 did not.

### Count tables at scale

Count tables were the language models inside speech recognition systems from the 1970s on. Some numbers the textbook gives for how far they were pushed: Google released a table of 5-word sequences counted from 1 trillion words of web text in 2006. Such tables were stored with "only 4-8 bits" per probability and pruned of rare rows to fit in memory.

They are also not finished. A 2024 paper, [Infini-gram](https://arxiv.org/abs/2401.17377) (Liu and others, published at COLM 2024), built a count model over 5 trillion tokens. It does not store a table. It keeps the text in an index and counts on demand, always using the longest context it can find, as your `backoff_model` does. The authors report that it picks the right next token 47% of the time on human-written text, and that combining it with a neural LLM improves the LLM's predictions. Solidity: a single peer-reviewed paper.

Count lookups also appear inside LLM serving software. The vLLM server's documentation for speculative decoding (dated 12 December 2026) lists "n-gram" among its "lookup methods" and describes it as "lightweight and easy to enable". The idea of speculative decoding is to guess the next few tokens cheaply and let the large model check them. Module 7 covers it.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Probabilities in a row add up to more than 1 | Divided by the number of different next words, not by the number of sightings | Assert that every row sums to 1 |
| Every count is 1 | The cell is set to 1 each time, not increased | Count a text with an obvious repeat, such as `a b a b` |
| `KeyError` during generation | The loop reached a word with no row, usually the last word of the text | Look rows up with `.get(key, {})` and stop when the row is empty |
| The model knows `the` but not `The` | The training text was lower-cased and the prompt was not, or the other way round | Run the prompt through the same `tokenize` as the text |
| Output is a copy of the training text | The context is too long for the amount of text, so most rows have one next word | Count the rows that hold more than one next word |
| Output stops after one word | A string was passed where a list of tokens was expected, so `tokens[-1]` is a single character | Print what the model receives on each call |
| `TypeError: unhashable type: 'list'` | A list was used as a dict key | Use `tuple(words[i:i + k])` |
| A higher `k` gives worse text on new prompts | Most contexts in the prompt were never seen | Back off to a shorter context |

### In production

When is a count table still the right tool, and when a network?

| | Count table | Neural network |
|---|---|---|
| Size | Grows with the text and with the context length | Fixed by the number of parameters |
| Speed of one prediction | A dictionary lookup | Millions to trillions of arithmetic operations |
| Unseen context | Nothing, or a shorter context | Always an answer |
| Can you see why it said that? | Yes: open the row and read the counts | No simple way |
| Adding new text | Count it and add to the rows | Train again |
| Quality on real language | Low | High |

The keyboard case in this lesson sits right on this trade. Google's team reports that its count model held 1.25 million n-grams, and that users expect the keyboard to respond within 20 milliseconds. The network built to take its place had 1.4 million parameters and shipped as a 1.4 megabyte file. The two are the same order of size. The network predicted better.

The rows in that table that favour the count model are the ones you will miss most with LLMs: seeing why an answer came out, and updating knowledge without training. Much of modules 9 to 12 is about getting those back with software around the model.

### Harder exercises

1. Write `to_probs_smoothed(row, vocab)` that adds one to the count of every word in `vocab`. Check the numbers in the table above: `little` should come out as 5 ÷ 44. Then generate with it at `k = 1`. Why is the text so much worse?
2. Measure reciting. For `k` from 1 to 6, print the share of rows that hold exactly one next word. On the story it should rise from 22 of 33 to 78 of 80. At which `k` does your own text start to recite?
3. Write Shannon's book method: `shannon_next(words, word, rng)` picks a random position where `word` occurs (not the last position of the text) and returns the word after it. Call it 10,000 times for `the` and compare the shares with `to_probs(table["the"])`. Why must they agree?
4. Hold some text back. Build the table from the first five sentences of the story and count how many of the two-word contexts in the last two sentences have a row. What does that number predict about the model on new text?
5. Make `step_model` able to count down, and to count in a way that needs two parameters, such as "times 2, plus 1". Then try to write, by hand, a function that continues the story. Where exactly do you get stuck, and what does that tell you about why parameters are learned?
6. Change `tokenize` so that single characters are the tokens, not words. V drops to about 30. Redo the table from step 4 up to `k = 8`. What do you gain and what do you lose against word tokens?

### Interview questions

**What is a language model?**
A function that takes the tokens so far and returns a probability for every token in its vocabulary. Text is produced by a loop that picks a token, appends it and calls the function again. A table of counts and a neural network both fit this definition.

**What is an n-gram model, and why was it replaced?**
It predicts the next word from the previous n − 1 words using counts from a corpus, normalised per row. It fails in two ways. The number of possible contexts grows exponentially with n, so almost all rows are never seen. And it cannot generalise: evidence about one context says nothing about a similar one. Neural models address both by computing the probabilities with a function whose parameters are shared across all contexts.

**What does the "large" in LLM refer to?**
The number of parameters, the learned numbers the function uses. For open models it is public, from millions to trillions. Anthropic and OpenAI publish no number for their closed models.

**Is an LLM a database of its training data?**
No. It is far smaller than its training text, it returns probabilities and not records, and it answers for inputs that were never in the data. It can reproduce some training text, and it can also produce fluent text that no source supports. Give the example of a count table joining `tom loved` and `the red ball`.

**Why can an LLM not cite its sources?**
Because generation does not retrieve documents. Each token is sampled from a computed distribution. Products that cite run a search step first and place the results in the prompt.

**Why does a longer context make a count model worse on new text, when it makes it better on its training text?**
Longer contexts are seen fewer times each, so more rows are empty or hold a single continuation. On the training text that looks like accuracy, because the model recites. On new text most contexts have no row.

**A model gave a wrong answer. Where is the bug?**
There may be none in the usual sense. The answer was a likely continuation of the input under the model's parameters. Look at the exact input, check whether the needed fact was in it, and test variations. You change behaviour through the input or through training, not by patching a rule.

Optional viewing. Karpathy's ["The spelled-out intro to language modeling: building makemore"](https://www.youtube.com/watch?v=PaCmpygFfXo) (7 September 2022) follows the same arc as this lesson, with single characters as tokens where ours are words, and in PyTorch. The matching chapters are [counting bigrams in a python dictionary at 9:24](https://www.youtube.com/watch?v=PaCmpygFfXo&t=564s), [sampling from the model at 24:02](https://www.youtube.com/watch?v=PaCmpygFfXo&t=1442s), and [PART 2: the neural network approach at 1:02:57](https://www.youtube.com/watch?v=PaCmpygFfXo&t=3777s), where the table is replaced by a function. His one-hour talk ["Intro to Large Language Models"](https://www.youtube.com/watch?v=zjkBMFhNj_g) (22 November 2023) is the general-audience version. By its title, the chapter nearest to this lesson is ["How do they work?" at 11:22](https://www.youtube.com/watch?v=zjkBMFhNj_g&t=682s).

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="count divided by the row total">

You have a text and no model. Describe, in three steps, how to get a next-word predictor from it by counting. Where does each probability come from?

<div slot="answer">

1. For every word in the text, tally the word that follows it. 2. To predict after a word, take its row and divide each count by the row's total. 3. Pick a word from those probabilities, add it to the text, and repeat. Every probability is a count divided by a total.

</div>
</recall-q>
<recall-q id="r2">

Why can the count table not simply be made to look further back? Give the two numbers that race each other.

<div slot="answer">

Rows possible is the number of different words to the power of the context length, so it multiplies at every step (33, then 1,089, then 35,937). Rows seen can never exceed the number of words in the text. Almost every row stays empty, the table has nothing to say for an empty row, and with long contexts it only recites its text.

</div>
</recall-q>
<recall-q id="r3">

A colleague says: "An LLM is a huge database of text with a search on top." Give the one-sentence correction, and one experiment from this lesson that supports it.

<div slot="answer">

An LLM is a function with learned numbers (parameters) that computes a probability for every next token, and a loop that picks. Evidence: the network gave ` boat` for a sentence with a made-up name that it cannot have stored. Or: the count table wrote `tom loved the red ball`, a sentence that is nowhere in its text. Or: the training text is 1.92 GB and the network file is 17 MB.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="jurafsky-martin-ngram-chapter,karpathy-makemore-1-counting,karpathy-intro-to-llms,3b1b-llms-explained-briefly,shannon-1948-communication,shannon-1951-prediction,tinystories-paper,infini-gram-paper,gboard-federated-keyboard-paper"></res-list>
