---
id: 3-transformer/encoders-and-bert
title: Encoders: BERT and masked language models
build: Flip the mask of an attention head so that it sees both directions, train it to fill blanks instead of guessing what comes next, and find out what it can and cannot do better than a GPT.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["softmax", "token", "training-vs-inference"]
widget: encoders-and-bert
sources:
  - Devlin et al., BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding | https://arxiv.org/abs/1810.04805 | 2018-10-11
  - Google, model card of bert-base-uncased | https://huggingface.co/google-bert/bert-base-uncased | opened 2026-12-26
  - Warner et al., ModernBERT | https://arxiv.org/abs/2412.13663 | 2024-12-18
  - Answer.AI, LightOn and others, Finally, a Replacement for BERT | https://huggingface.co/blog/modernbert | 2024-12-19
---

A GPT reads from left to right, because it has to write from left to right. But many jobs write nothing. Is this mail spam? Which words are a person's name? Does this page answer that question? The whole text is already there, so why should a word not look at what comes after it?

An [[encoder]] is a transformer without that restriction. The change in the code is one line. The consequences are larger: it needs another way to train, and it can no longer chat.

### What runs on this page

- **Two very small models, in plain Python.** Each has one attention layer with two heads and 566 numbers. They have the same design, the same random start and the same training examples. One may look to both sides, the other only to the left. They were trained beforehand by this lesson's script (20,000 steps each), and your page loads the finished weights.
- **The data** is module 2's list of 1,000 made-up names, 800 for training and 200 held out. One rule holds for all of them: a name never mixes `e i` with `a o u`.
- **BERT itself does not run here.** Numbers about real models are quoted, each with its source.

## Predict

Two names have a blank in the same place: `n_len` and `n_lan`. A model that reads only from left to right has to say what belongs in the blank.

<predict-q id="p-same" kind="choice">

How do its two answers differ?

- For `n_len` it prefers e and i, for `n_lan` a, o and u
- <span data-correct>They do not differ at all</span>
- The second is less certain

<div slot="reveal">

**Not at all.** Up to the blank both names are the same: `n`. The letter that decides stands to the right. Our left-only model gives e or i 33% in both cases. The model that looks to both sides gives e or i **100%** for `n_len` and **0%** for `n_lan` (rounded).

</div>
</predict-q>

## Play

Write a name and put `_` where a letter is missing. The model reads `_` as the mask token.

1. Compare `n_len` and `n_lan`, first with both sides, then left only. Which head finds the other vowel?
2. Look at `_ilen` left only. What can it know about the first letter?
3. Try `n_l_n`. Look at blank 1, then at blank 2. Is the model sure? Remember this one for later.

<blank-desk id="desk"></blank-desk>

The player follows the blank through the model.

<flow-player flow="fill-one-blank" input-from="#desk" title="One blank, one pass"></flow-player>

## The idea

### One line less

In [the mask lesson](#/l/3-transformer/scaling-and-the-causal-mask) every token could look at itself and at earlier tokens. The rule for place `i` was `j <= i`. An encoder drops it: every place may look at every place.

Only one kind of place stays hidden: [[padding]]. Texts in a batch have different lengths, and the short ones are filled up with a token that means nothing. Nobody may read it.

<figure class="hand-note">
<svg viewBox="0 0 440 176" role="img" aria-label="Causal: a triangle, each row sees itself and the past. Encoder: a full square, each row sees everything.">
  <text x="20" y="30" font-size="19">GPT: causal</text>
  <path class="ink" d="M20 44 L132 44 L132 156 L20 156 Z M48 44 L48 156 M76 44 L76 156 M104 44 L104 156 M20 72 L132 72 M20 100 L132 100 M20 128 L132 128"/>
  <path class="ink hl" d="M24 48 L44 68 M24 76 L44 96 M52 76 L72 96 M24 104 L44 124 M52 104 L72 124 M80 104 L100 124 M24 132 L44 152 M52 132 L72 152 M80 132 L100 152 M108 132 L128 152"/>
  <text x="200" y="30" font-size="19">BERT: everything</text>
  <path class="ink" d="M200 44 L312 44 L312 156 L200 156 Z M228 44 L228 156 M256 44 L256 156 M284 44 L284 156 M200 72 L312 72 M200 100 L312 100 M200 128 L312 128"/>
  <path class="ink hl" d="M204 48 L224 68 M232 48 L252 68 M260 48 L280 68 M288 48 L308 68 M204 76 L224 96 M232 76 L252 96 M260 76 L280 96 M288 76 L308 96 M204 104 L224 124 M232 104 L252 124 M260 104 L280 124 M288 104 L308 124 M204 132 L224 152 M232 132 L252 152 M260 132 L280 152 M288 132 L308 152"/>
  <text x="330" y="96" font-size="16" class="soft">row = who</text>
  <text x="330" y="118" font-size="16" class="soft">looks</text>
</svg>
</figure>

### It needs another task

A GPT is trained with "guess the next token". That needs the causal mask: otherwise the answer stands right there in the input. The BERT paper puts it like this: with both directions, each word could indirectly "see itself".

So the task changes. **Take a token out, put a special [[mask token|mask-token]] in its place, and ask what was there.** Every word that is left may be read, on both sides. This is a [[masked language model|masked-language-model]]. As with a GPT, nobody has to label anything. The text is its own answer sheet.

<predict-q id="i-loss" kind="number" answer="1">

`nilen` has five letters. We hide the first `i`. The model gives probabilities at every place. At how many places do we compute a loss?

<div slot="reveal">

**1**, at the blank. At the other four the letter stands in the input, so there is nothing to learn from guessing it. A GPT gets a loss at *every* place. This is a real price: one pass over a text teaches an encoder less. BERT hides 15% of the tokens.

</div>
</predict-q>

### What comes out

A GPT is used by its last place: what comes next? An encoder gives one list of numbers for *each* place, and each list was made with the whole text in view. On top of that you put a small last layer for your job:

- one label for the whole text: spam or not,
- one label for each token: a name, a date, nothing,
- one vector for the text, for [search](#/l/9-rag/semantic-search).

One pass, then finished. Nothing is written token by token.

## Code along

Three steps. Replace each `____` and press **Run**.

### Step 1: flip the mask

`allowed(side, ids, i)` returns the places that place `i` may look at. `ids` holds token ids, `PAD` is the id of padding. The supplied `fill(model, ids, i, side)` calls *your* function, lets the two heads read those places, and turns what they read into 20 probabilities.

`BOTH` and `LEFT` are the two finished models.

<py-cell id="s1-mask" title="Step 1 · who may look where" uses="names_lab,blank_model,blank_weights">
<script type="text/x-python" data-part="starter">
def allowed(side, ids, i):
    places = [j for j in range(len(ids)) if ____]          # padding is hidden from everybody
    if side == "left":
        places = [j for j in places if ____]               # the causal mask of a GPT
    return places

ids = to_tokens("nil") + [PAD, PAD]                        # . n i l . and two places of padding
for side in ("left", "both"):
    print(side)
    for i in range(5):
        print("  ", TOKENS[ids[i]], " ".join("x" if j in allowed(side, ids, i) else "-" for j in range(len(ids))))

for text in ("n_len", "n_lan"):
    ids = to_tokens(text)
    for side, model in (("both", BOTH), ("left", LEFT)):
        p = dict(zip(SYMBOLS, fill(model, ids, 2, side)))
        print(f"{text} {side}:  e or i {p['e'] + p['i']:.0%}   a, o or u {p['a'] + p['o'] + p['u']:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def allowed(side, ids, i):
    places = [j for j in range(len(ids)) if ids[j] != PAD]    # padding is hidden from everybody
    if side == "left":
        places = [j for j in places if j <= i]             # the causal mask of a GPT
    return places

ids = to_tokens("nil") + [PAD, PAD]                        # . n i l . and two places of padding
for side in ("left", "both"):
    print(side)
    for i in range(5):
        print("  ", TOKENS[ids[i]], " ".join("x" if j in allowed(side, ids, i) else "-" for j in range(len(ids))))

for text in ("n_len", "n_lan"):
    ids = to_tokens(text)
    for side, model in (("both", BOTH), ("left", LEFT)):
        p = dict(zip(SYMBOLS, fill(model, ids, 2, side)))
        print(f"{text} {side}:  e or i {p['e'] + p['i']:.0%}   a, o or u {p['a'] + p['o'] + p['u']:.0%}")
</script>
<script type="text/x-python" data-part="check">
_ids = to_tokens("nil") + [PAD, PAD]
_b, _l = allowed("both", _ids, 2), allowed("left", _ids, 2)
assert 5 not in _b and 6 not in _b, f"Place 2 looks at padding: {_b}. Keep only places where ids[j] is not PAD."
assert _b == [0, 1, 2, 3, 4], f"With both sides place 2 may look at places 0 to 4. Yours: {_b}."
assert 2 in _l, f"A token may look at itself too: j <= i. Yours for place 2: {_l}."
assert _l == [0, 1, 2], f"Left only, place 2 may look at places 0, 1 and 2. Yours: {_l}."
assert allowed("left", [PAD, 0, 5, 0], 2) == [1, 2], "Padding can also stand on the left. Hide it by its id, not by its place."
</script>
<div data-hint><code>ids[j] != PAD</code></div>
<div data-hint>Itself and everything earlier: <code>j &lt;= i</code></div>
</py-cell>

The two pictures are a triangle and a square, with the padding cut off. And the numbers of the Predict question are there: 100% against 0% with both sides, 33% twice from the left.

### Step 2: make a training example

Now the task. Choose one letter by chance, remember it, and put `MASK` in its place. The start and end marks are never chosen. The supplied `learn` then takes one training step at the blank: it changes the model's numbers a little to make this loss smaller (`0.1` is the size of the step). It returns the loss from before the step.

<py-cell id="s2-blank" title="Step 2 · hide one letter" uses="names_lab,blank_model" needs="s1-mask">
<script type="text/x-python" data-part="starter">
def make_blank(ids, roll):
    """(the ids with one letter hidden, its place, the letter that was there). ids itself stays as it is."""
    i = 1 + int(roll() * (len(ids) - 2))                   # any place except the first and the last
    answer = ____
    seen = ____                                            # a copy of ids with MASK at place i
    return seen, i, answer

roll = dice(6)
for _ in range(4):
    seen, i, answer = make_blank(to_tokens("nilen"), roll)
    print("".join(TOKENS[t] for t in seen), " the answer:", TOKENS[answer])

model = new_model()                                        # 566 random numbers
print("one blank, four steps:", [round(learn(model, seen, i, answer, "both", 0.1), 2) for _ in range(4)])
</script>
<script type="text/x-python" data-part="solution">
def make_blank(ids, roll):
    """(the ids with one letter hidden, its place, the letter that was there). ids itself stays as it is."""
    i = 1 + int(roll() * (len(ids) - 2))                   # any place except the first and the last
    answer = ids[i]
    seen = ids[:i] + [MASK] + ids[i + 1:]                  # a copy of ids with MASK at place i
    return seen, i, answer

roll = dice(6)
for _ in range(4):
    seen, i, answer = make_blank(to_tokens("nilen"), roll)
    print("".join(TOKENS[t] for t in seen), " the answer:", TOKENS[answer])

model = new_model()                                        # 566 random numbers
print("one blank, four steps:", [round(learn(model, seen, i, answer, "both", 0.1), 2) for _ in range(4)])
</script>
<script type="text/x-python" data-part="check">
_ids = to_tokens("vume")
_seen, _i, _a = make_blank(_ids, dice(2))
assert _a != MASK, "The answer is the mask itself. Remember the letter before you hide it, or hide it in a copy."
assert _ids == to_tokens("vume"), "Your function changed the name it was given. Make a new list: ids[:i] + [MASK] + ids[i + 1:]."
assert _seen[_i] == MASK, f"Place {_i} should hold MASK. It holds {_seen[_i]}, so the answer can still be read."
assert len(_seen) == len(_ids), f"The list had {len(_ids)} tokens and now has {len(_seen)}. The mask takes the place of the letter. It is not added."
assert _a == _ids[_i] and [t for k, t in enumerate(_seen) if k != _i] == [t for k, t in enumerate(_ids) if k != _i], "Only place i may change, and the answer is ids[i]."
</script>
<div data-hint>The answer is <code>ids[i]</code>.</div>
<div data-hint><code>ids[:i] + [MASK] + ids[i + 1:]</code></div>
</py-cell>

The finished models did this 20,000 times, with a new blank each time. That takes several seconds per model in ordinary Python, so the page does not repeat it.

### Step 3: what is the right side worth?

`blanks(HELD)` hides every letter of the 200 held-out names once: 1,202 blanks. For each model, count how often the likeliest letter is the right one, and compute the [[perplexity]] at the blanks.

<py-cell id="s3-grade" title="Step 3 · both sides against left only" uses="names_lab,blank_model,blank_weights" needs="s1-mask">
<script type="text/x-python" data-part="starter">
def grade_blanks(model, side, data):
    right = surprise = 0
    for ids, i, answer in data:
        p = fill(model, ids, i, side)
        right += ____                                      # is the likeliest symbol the answer?
        surprise += ____
    return right / len(data), math.exp(surprise / len(data))

data = blanks(HELD)
for side, model in (("both", BOTH), ("left", LEFT)):
    share, value = grade_blanks(model, side, data)
    print(f"{side}: right {share:.1%}, perplexity {value:.2f}")
</script>
<script type="text/x-python" data-part="solution">
def grade_blanks(model, side, data):
    right = surprise = 0
    for ids, i, answer in data:
        p = fill(model, ids, i, side)
        right += p.index(max(p)) == answer                 # is the likeliest symbol the answer?
        surprise += -math.log(p[answer])
    return right / len(data), math.exp(surprise / len(data))

data = blanks(HELD)
for side, model in (("both", BOTH), ("left", LEFT)):
    share, value = grade_blanks(model, side, data)
    print(f"{side}: right {share:.1%}, perplexity {value:.2f}")
</script>
<script type="text/x-python" data-part="check">
_s, _v = grade_blanks(BOTH, "both", data)
assert _s <= 1, f"A share cannot be {_s:.2f}. Add 1 only when p.index(max(p)) equals the answer."
assert _v > 1, "Perplexity is never below 1. The surprise is -log, with the minus."
assert _v < 20, f"The perplexity is {_v:.1f}. Use the probability of the answer, p[answer]."
assert abs(_v - 3.147) < 0.01, f"The perplexity with both sides should be 3.15. Yours is {_v:.2f}. Take p[answer], not the largest probability."
assert abs(_s - 0.478) < 0.002, f"47.8% should be right. Yours: {_s:.1%}. Compare the place of the largest probability with the answer."
</script>
<div data-hint><code>p.index(max(p))</code> is the likeliest symbol's id.</div>
<div data-hint><code>-math.log(p[answer])</code></div>
</py-cell>

| 1,202 held-out blanks | Right | Perplexity |
|---|---|---|
| looks to both sides | **47.8%** | **3.15** |
| looks left only | 28.7% | 5.80 |

Same size, same data, same number of steps. The gap is largest where the left side is empty of clues. For the *first* vowel of a name it is 43.5% against 11.5%.

(Even a perfect model would often be wrong here: when `e` and `i` both fit, nobody can know which one it was.)

## Break it

<break-it id="b1">

**Experiment 1: forget to hide the answer.** We train a fresh model on both sides, but leave the letter in its place. It has to say which letter stands at place `i`, and it may look at place `i`.

The finished model needed 20,000 steps to bring the loss from 2.6 to 1.1.

<predict-q id="b1-p" kind="choice">

After only 1,000 steps the loss of the new model is about 0.24. How does it do on real blanks?

- Better than the finished model: its loss is lower
- A little worse, because it had fewer steps
- <span data-correct>Worse than a model that knows nothing</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the answer left in place" uses="names_lab,blank_model">
<script type="text/x-python" data-part="starter">
open_book = [(ids[:i] + [answer] + ids[i + 1:], i, answer) for ids, i, answer in blanks(TRAIN)]
model = new_model()
losses = train_blanks(model, open_book, 1000, "both")
print("loss of each tenth:", [round(v, 2) for v in losses])

share, value = grade(model, blanks(HELD), "both")
print(f"on real blanks: right {share:.1%}, perplexity {value:.1f}  (knowing nothing is 20)")
</script>
</py-cell>

<div slot="why">

**Perplexity 25, and knowing nothing is 20.** The model learned to copy: "say what stands at your own place". That is easy, and it gives a wonderful loss. It learned nothing about names. At a real blank it finds the mask token, which it has never seen in training.

A GPT with a forgotten causal mask fails in the same way: a loss that is too good, and nothing behind it. When a loss falls much faster than it should, ask whether the answer is in the input.

BERT has a gentler form of the same worry. In use there are no mask tokens, only ordinary text. So it is also trained on some places that are *not* hidden. You build that rule in Go deeper.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: let the encoder write.** We hide *all* vowels of each held-out name and let the good model fill them. Once it fills all blanks in one pass, each from its own probabilities. Once it fills one blank, looks again, and fills the next.

<predict-q id="b2-p" kind="choice">

In how many of the names filled *in one pass* are `e i` and `a o u` mixed?

- Under 5%: it knows the rule
- <span data-correct>About 44%</span>
- About 90%

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · all at once, or one by one" uses="names_lab,blank_model,blank_weights">
<script type="text/x-python" data-part="starter">
def write_vowels(name, roll, one_by_one):
    ids = to_tokens(name)
    places = [i for i, t in enumerate(ids) if TOKENS[t] in "aeiou"]
    for i in places:
        ids[i] = MASK
    start = ids[:]
    for i in places:
        p = fill(BOTH, ids if one_by_one else start, i)    # look at the filled name, or at the one full of blanks
        ids[i] = SYMBOLS.index(pick(dict(zip(SYMBOLS, p)), roll()))
    return "".join(SYMBOLS[t] for t in ids[1:-1])

for one_by_one in (False, True):
    roll = dice(1)
    made = [write_vowels(name, roll, one_by_one) for name in HELD for _ in range(5)]
    broken = sum(mixed(name) for name in made) / len(made)
    print("one by one " if one_by_one else "all at once", f"rule broken {broken:.1%}", made[:20:5])
</script>
</py-cell>

<div slot="why">

**44.0% all at once, 2.7% one by one.** In one pass each blank gets its own answer, and none of them knows what the others will say. In `n_l_n` each blank says "a vowel, of one kind or the other". Both statements are right alone. Drawn separately, they clash.

One by one it works, because the second blank can read what stands in the first. But now you need one pass for every blank, as a GPT does, and the model was never trained to judge a half-written text.

So a masked language model knows what fits *into* a text. It has no built-in way to write one. A family of newer models makes a method out of filling blanks in several rounds: [diffusion language models](#/l/16-frontier/diffusion-language-models).

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 440 142" role="img" aria-label="n blank l blank n. In one pass: blank one says i, blank two says o, a clash. One by one: first i, then it reads the i and says e.">
  <text x="14" y="34" font-size="20">n _ l _ n</text>
  <text x="130" y="34" font-size="18">in one pass:</text>
  <text x="250" y="34" font-size="20">n i l o n</text>
  <path class="ink no" d="M248 28 L322 24"/>
  <text x="130" y="78" font-size="18">one by one:</text>
  <text x="250" y="78" font-size="17">n i l _ n → n i l e n</text>
  <path class="ink hl" d="M248 86 Q340 93 430 85"/>
  <text x="14" y="126" font-size="17" class="soft">blanks filled together do not talk to each other</text>
</svg>
</figure>

## In real models

**BERT, October 2018.** The base model has 12 layers, 768 numbers for each token, 12 heads and 110 million parameters. The large one has 340 million. It read 800 million words of books and 2,500 million words of English Wikipedia, for one million steps. It also had a second task that we left out: do these two sentences follow each other?

**How it is used.** Every text starts with a special token, `[CLS]`. Its output stands for the whole text, and a small classifier is trained on top. For tagging, every token's own output gets a label. The authors' point was that *one* model, trained once on plain text, could then be adapted to many tasks with little change.

**It is still at work.** ModernBERT, of December 2024, is the same idea with newer parts: trained on 2 trillion tokens, for texts of up to 8,192 tokens. Its authors describe a job of the kind encoders are made for: judging 15 trillion tokens of web text by quality. With a small fine-tuned BERT-type model it took 6,000 GPU hours, about $60,000. They put the same reading at over one million dollars with the cheapest large model they considered, at 2024 prices. (They sell the encoder side of this story. The arithmetic is easy to check: 15 million times a million tokens at $0.075.)

<right-now checked="2026-12-26">

The model card of `bert-base-uncased` shows 28 million downloads in the last month, eight years after the paper. <claim-tag kind="documented"></claim-tag>

</right-now>

**When an encoder still beats a GPT**

| Your job | Take | Because |
|---|---|---|
| A fixed set of labels, millions of texts, some labelled examples | Encoder | One pass, small, cheap, and a probability for each label |
| Mark words: names, amounts, personal data | Encoder | One label for each token, with both sides in view |
| Search and [reranking](#/l/9-rag/reranking) | Encoder | It reads and gives a vector or a score |
| No labelled examples, or the labels change weekly | GPT-style model with a prompt | No training needed |
| Anything that writes text | GPT-style model | An encoder has no way to write |

## Go deeper

### Exercise: hide like BERT

BERT chooses 15% of the tokens. Of those chosen, 80% become the mask token, 10% become a *random* token, and 10% stay **unchanged**. The model has to name the original in all three cases.

Why not always the mask? In use there is no mask token. If the model only ever had to work where a mask stands, it could treat all other places carelessly. With this rule any word may be a question, even one that looks normal.

<py-cell id="d1-hide" title="Harder 1 · 15%, then 80 / 10 / 10" uses="names_lab,blank_model">
<script type="text/x-python" data-part="starter">
def hide(ids, roll):
    """(what the model sees, the answers). An answer is None where nothing is asked."""
    seen, answers = ids[:], [None] * len(ids)
    for i in range(1, len(ids) - 1):                       # never the marks at both ends
        if ____:
            answers[i] = ids[i]
            r = roll()
            if ____:
                seen[i] = MASK
            elif ____:
                seen[i] = 1 + int(roll() * 19)             # any letter
    return seen, answers

roll = dice(4)
for name in ("nilen", "sholumo", "vemithe", "gardo", "tandoros"):
    seen, answers = hide(to_tokens(name), roll)
    print(f"{name:<9} sees {''.join(TOKENS[t] for t in seen):<11} asked:", {i: TOKENS[a] for i, a in enumerate(answers) if a is not None})
</script>
<script type="text/x-python" data-part="solution">
def hide(ids, roll):
    """(what the model sees, the answers). An answer is None where nothing is asked."""
    seen, answers = ids[:], [None] * len(ids)
    for i in range(1, len(ids) - 1):                       # never the marks at both ends
        if roll() < 0.15:
            answers[i] = ids[i]
            r = roll()
            if r < 0.8:
                seen[i] = MASK
            elif r < 0.9:
                seen[i] = 1 + int(roll() * 19)             # any letter
    return seen, answers

roll = dice(4)
for name in ("nilen", "sholumo", "vemithe", "gardo", "tandoros"):
    seen, answers = hide(to_tokens(name), roll)
    print(f"{name:<9} sees {''.join(TOKENS[t] for t in seen):<11} asked:", {i: TOKENS[a] for i, a in enumerate(answers) if a is not None})
</script>
<script type="text/x-python" data-part="check">
_roll, _asked, _mask, _same, _all = dice(9), 0, 0, 0, 0
for _name in TRAIN * 4:
    _ids = to_tokens(_name)
    _seen, _ans = hide(_ids, _roll)
    _all += len(_name)
    for _t, _s, _a in zip(_ids, _seen, _ans):
        assert _a is None or _a == _t, "The answer is the original token, also when a random one is shown."
        assert _a is not None or _s == _t, "A token changed although nothing is asked there."
        if _a is not None:
            _asked, _mask, _same = _asked + 1, _mask + (_s == MASK), _same + (_s == _t)
assert abs(_asked / _all - 0.15) < 0.015, f"About 15% of the letters should be asked. Yours: {_asked / _all:.0%}."
assert abs(_mask / _asked - 0.8) < 0.03, f"About 80% of the asked letters should become the mask. Yours: {_mask / _asked:.0%}."
assert abs(_same / _asked - 0.105) < 0.03, f"About one in ten should stay as it is. Yours: {_same / _asked:.0%}. The same r decides both: below 0.8 the mask, below 0.9 a random letter, else unchanged."
</script>
<div data-hint>The first question: <code>roll() &lt; 0.15</code></div>
<div data-hint>One number <code>r</code> decides the rest: <code>r &lt; 0.8</code>, then <code>r &lt; 0.9</code>.</div>
</py-cell>

Over the training names, five times each, our script counts 15.0% asked, 79.7% of those hidden and 10.8% unchanged. (A little above 10%, because the random letter is sometimes the old one.)

How much does the rule matter? The paper tried others. After full fine-tuning on a language inference task all variants land between 83.6% and 84.4%. The difference is larger when BERT's outputs are used as they are, without training them further: 94.9 with the rule and 94.0 with masks only, on a test that tags names. So it is a refinement, and not the heart of the method.

### Exercise: can a left-to-right model fill a blank after all?

It can, if you ask differently. Put each of the 19 letters into the blank, let the model grade the *whole* name, and take the best. The letters on the right then count too, because a wrong vowel makes them surprising.

We use the network of [An MLP language model](#/l/2-language-models/mlp-language-model), which predicts the next letter from the last three.

<py-cell id="d2-try" title="Harder 2 · try every letter" uses="names_lab,name_net">
<script type="text/x-python" data-part="starter">
net = train(new_net(), examples(TRAIN))                    # reads three letters, says what comes next

def surprise(name):
    """How surprised the network is by a whole name, the end included."""
    return sum(-math.log(forward(net, context)[2][answer]) for context, answer in examples([name]))

def fill_by_trying(before, after):
    """The letter that makes the whole name least surprising."""
    return min(____, key=lambda letter: ____)

for before, after in (("n", "len"), ("n", "lan"), ("ni", "en")):
    print(f"{before}_{after} ->", fill_by_trying(before, after))

data = [(name[:k], name[k + 1:], name[k]) for name in HELD[:25] for k in range(len(name))]
right = sum(fill_by_trying(b, a) == letter for b, a, letter in data)
passes = sum(19 * (len(b) + len(a) + 2) for b, a, _ in data)
print(f"right: {right} of {len(data)}, {passes / len(data):.0f} predictions for each blank")
</script>
<script type="text/x-python" data-part="solution">
net = train(new_net(), examples(TRAIN))                    # reads three letters, says what comes next

def surprise(name):
    """How surprised the network is by a whole name, the end included."""
    return sum(-math.log(forward(net, context)[2][answer]) for context, answer in examples([name]))

def fill_by_trying(before, after):
    """The letter that makes the whole name least surprising."""
    return min(SYMBOLS[1:], key=lambda letter: surprise(before + letter + after))

for before, after in (("n", "len"), ("n", "lan"), ("ni", "en")):
    print(f"{before}_{after} ->", fill_by_trying(before, after))

data = [(name[:k], name[k + 1:], name[k]) for name in HELD[:25] for k in range(len(name))]
right = sum(fill_by_trying(b, a) == letter for b, a, letter in data)
passes = sum(19 * (len(b) + len(a) + 2) for b, a, _ in data)
print(f"right: {right} of {len(data)}, {passes / len(data):.0f} predictions for each blank")
</script>
<script type="text/x-python" data-part="check">
_g = fill_by_trying("n", "len")
assert fill_by_trying("vur", "") != ".", "The dot is the end mark and not a letter. Try SYMBOLS[1:]."
assert len(_g) == 1, "Return one letter: the candidates are SYMBOLS[1:]."
assert _g in "ei", f"For n_len the best letter should be e or i. Yours is {_g}. Grade the whole name, before + letter + after."
assert fill_by_trying("n", "lan") in "aou", "For n_lan it should be a, o or u. The letters after the blank must be part of the graded name."
_want = min(SYMBOLS[1:], key=lambda s: surprise("v" + s + "nde"))
assert fill_by_trying("v", "nde") == _want, "Take the letter with the smallest surprise."
</script>
<div data-hint>The candidates are all symbols except the dot: <code>SYMBOLS[1:]</code>.</div>
<div data-hint><code>surprise(before + letter + after)</code></div>
</py-cell>

On all 1,202 held-out blanks the script finds 42.9% right this way. The same network that only looks at the letters before gets 24.2%, and our encoder 47.8% with one pass. (The two are built differently, so compare the size of the jump and not the last points.)

The information is there for a left-to-right model too. It pays with 141 predictions for each blank instead of one. With a vocabulary of 30,000 tokens nobody would try them all.

A large GPT-style model has another way out: you give it the text with a gap and *ask*. By the time it answers, the whole text lies to the left. That works well, and it is why "a GPT cannot see the right side" is wrong as a general sentence. The question is what it costs for each text.

### Why an encoder cannot keep its work

When a GPT adds a token, everything it computed before stays valid: earlier tokens cannot see the new one. So it stores the old keys and values (a [[KV cache|kv-cache]]) and computes one new row.

In an encoder every token sees every other. Add one word at the end, and all outputs change. Nothing can be kept. Writing 100 words one at a time would mean reading the growing text 100 times. For text that is complete, this costs nothing: there is only one pass anyway.

### The same block

| | GPT | BERT |
|---|---|---|
| Who sees whom | itself and the past | everybody, except padding |
| Training task | next token, at every place | hidden tokens, at 15% of the places |
| What you use | the last place, again and again | all places, once |
| Cost of a label | read the text, then write the label | read the text |
| Grade during training | loss, perplexity of the text | loss at the blanks only |

The attention formula, the heads, the residual connections and the feed-forward blocks are the same. BERT's authors chose the base model's size to match the first GPT, so that the two could be compared.

Do not compare the two perplexities, though. Ours, 3.15 and 5.80, are for *one* missing letter with the rest given. A GPT's perplexity is for a whole text from the first token on. Hugging Face's guide calls the metric "not well defined for masked language models like BERT".

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Loss close to 0 within minutes | The answer is still in the input | Look at one example exactly as it enters the model |
| A result depends on the other texts in the batch | Padding is not hidden | Run a text alone and in a batch, and compare |
| The loss hardly moves, and looks tiny | It is averaged over all places, also those where nothing was asked | Count the places with an answer |
| Good on mask tests, poor as a classifier | It was used without fine-tuning. The paper says that the `[CLS]` output is not a meaningful sentence vector by itself | Fine-tune, or use a model trained for sentence vectors |
| The end of long documents is ignored | The text was cut at the model's limit, 512 tokens for BERT | Log how many texts were cut |

### Harder exercises

1. Give the both-sides model only the left side (`fill(BOTH, ids, i, "left")`). It gets 23.7% right, less than the model that was *trained* that way (28.7%). Why?
2. Fill the vowels in Experiment 2 from right to left. Does the share of broken names change?
3. Find spelling mistakes: change one letter in a name, hide each place in turn, and point at the letter the model finds least likely. How often is it the changed one?
4. In `look`, take out the number for the distance (`h["D"]`). Which blanks suffer most, and why?

### Interview questions

**What is the difference between an encoder and a decoder-only model?**
The mask, and what follows from it. An encoder sees both directions, is trained to restore hidden tokens and gives one output for each token in one pass. A decoder-only model sees the past only, is trained on the next token at every place, and can write.

**Why can you not train a both-sided model on "predict the next token"?**
The next token is in its input. It would learn to copy it, with a loss near 0. We measured this: 0.24 after 1,000 steps, and worse than guessing on real blanks.

**You classify 50 million support tickets into 12 labels. What do you use?**
Start with a large model and a prompt to get going and to produce labels for a few thousand tickets, and check them. Then fine-tune a small encoder on them: one pass for each ticket, and a probability you can set a limit on. Compare both on the same labelled test set, and include the running cost.

**Why is BERT bad at generating text?**
Blanks filled in one pass do not know about each other. One by one it needs a full pass for each token, without a cache, on half-finished texts it was not trained for.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What changes in the attention mask between a GPT and BERT, and which places stay hidden in both?

<div slot="answer">

A GPT's token sees itself and earlier tokens. BERT's token sees all tokens. Padding stays hidden in both.

</div>
</recall-q>
<recall-q id="r2">

Why does BERT need the mask token? What happened when we left the answer in place?

<div slot="answer">

With both directions visible the model could read the answer. Our model then learned to copy: a loss of 0.24 after 1,000 steps, but a perplexity of 25 on real blanks, worse than knowing nothing (20).

</div>
</recall-q>
<recall-q id="r3">

Name two jobs for an encoder and one it cannot do well, with the reason.

<div slot="answer">

Classifying many texts, tagging tokens, search vectors, reranking: one pass with the whole text in view. Writing text: blanks filled in one pass clash (44% of our names mixed the vowels), and one by one it needs a full pass for each token.

</div>
</recall-q>
</recall-set>

Next: [Encoder-decoder, cross-attention and beam search](#/l/3-transformer/encoder-decoder-and-beam-search), where one half reads both ways and the other half writes. Training an encoder for your own labels is in [Fine-tune an encoder](#/l/5-training/fine-tune-an-encoder).

## Resources

<res-list ids="devlin-bert-2018,modernbert-blog-2024,bert-base-uncased-card,clark-what-does-bert-look-at"></res-list>
