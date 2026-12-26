---
id: 9-rag/choosing-an-embedding-model
title: Choosing an embedding model
build: Score three embedding models on 32 questions of your own, decide with a rule you fixed in advance, and cut a vector to a twelfth of its size to see what is lost.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["embedding", "cosine-similarity", "reading-a-benchmark-claim"]
widget: choosing-an-embedding-model
sources:
  - Muennighoff et al., MTEB: Massive Text Embedding Benchmark | https://arxiv.org/abs/2210.07316 | 2022-10-13, revised 2023-03-19
  - MTEB leaderboard, English v2 | https://mteb-leaderboard.hf.space/benchmark/MTEB-eng-v2 | opened 2026-12-26
  - Kusupati et al., Matryoshka Representation Learning | https://arxiv.org/abs/2205.13147 | 2022-05-26, revised 2024-02-08
  - Model card, nomic-embed-text-v1.5 | https://huggingface.co/nomic-ai/nomic-embed-text-v1.5 | opened 2026-12-26
  - Model card, e5-small-v2 | https://huggingface.co/intfloat/e5-small-v2 | opened 2026-12-26
  - OpenAI, Vector embeddings guide | https://developers.openai.com/api/docs/guides/embeddings | opened 2026-12-26
  - OpenAI, Pricing | https://developers.openai.com/api/docs/pricing | opened 2026-12-26
  - Voyage AI, Text embeddings | https://docs.voyageai.com/docs/embeddings | opened 2026-12-26
  - Voyage AI, Pricing | https://docs.voyageai.com/docs/pricing | opened 2026-12-26
---

[Semantic search](#/l/9-rag/semantic-search) used one embedding model because we picked it. There are hundreds. A public scoreboard ranks them, and none of its tests are your documents. In this lesson you run three models on the same questions, compare them one question at a time, and decide with a rule that was written down first. Then you make vectors shorter, which is the other half of the choice.

### What runs on this page

- **The library** is the invented Brindle Lockers handbook, in 82 pieces. **The questions** are ours: 32 for practice and 32 held out.
- **Three small open models** were run once on a server: `all-MiniLM-L6-v2`, `e5-small-v2` and `nomic-embed-text-v1.5`, each with 8-bit weights. Their vectors are a recording. Every search, score and decision runs here. These are not today's best models. They are three you could run yourself for nothing.
- **One model has been here before.** [Reranking](#/l/9-rag/reranking) already reported MiniLM on these questions, both halves. Only the other two are new to them.
- **The rule was fixed before the two new models ran.** You will see it in step 3.

## Predict

On the public scoreboard, the average retrieval score is 48.5 for E5, 48.0 for Nomic and 42.9 for MiniLM.

<predict-q id="p-board" kind="choice">

E5 and MiniLM now search our handbook for the same 32 practice questions. For each one we note the place of the first right piece. What do you expect?

- E5 places nearly every question better
- E5 places about half better, and hardly any worse
- <span data-correct>Most are a tie, and the rest split almost evenly</span>

<div slot="reveal">

**Ties, and a near even split.** E5 is better on 6 questions, worse on 5, and equal on 21. A lead of 5.5 points on a scoreboard became 6 against 5 on our practice questions. That does not make the scoreboard wrong. It measured other texts.

</div>
</predict-q>

## Play

Each square is one question. The questions stand in the same order in all three rows, so you can compare them up and down.

1. Stay on the practice questions. Which model has the highest MRR, the mean of 1 ÷ place? Now switch to held out. Is it the same one?
2. Pick "The driver put it in the wrong box…" among the held-out questions. Where is the right piece for each model?
3. Cut Nomic to 64 numbers. What happens to its row, and to its bytes?
4. Tick **Forget the prefix**. Does anything warn you?

<model-race id="race"></model-race>

The player cuts one real question vector, step by step. Choose a size in the box first.

<flow-player flow="shorten-a-vector" input-from="#race" title="A vector, cut short"></flow-player>

## The idea

A scoreboard answers "which models are worth trying?". Only your questions answer "which one do I use?".

**MTEB** is the usual scoreboard, the Massive Text Embedding Benchmark. Its paper says: "We find that no particular text embedding method dominates across all tasks." Three habits turn it into a decision:

1. **Shortlist** two or three models that can do the job at all: your language, your text length, your licence, your machine.
2. **Compare in pairs.** Same pieces, same questions. For each question, which model has the right piece higher? [[Pairs|paired-comparison]] ignore what is easy for both.
3. **Fix the rule first.** Otherwise you will find a reason for the model you like.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 206" role="img" aria-label="A public scoreboard gives you three names. Your own questions choose one of them.">
  <text x="14" y="32" font-size="20">scoreboard</text>
  <path class="ink" d="M120 26 L156 26 M146 19 L158 26 L146 33"/>
  <text x="168" y="32" font-size="20">3 names</text>
  <text x="14" y="86" font-size="20">your questions</text>
  <path class="ink" d="M156 80 L186 80 M176 73 L188 80 L176 87"/>
  <text x="198" y="86" font-size="20">1 model</text>
  <path class="ink hl" d="M12 96 Q80 102 150 95"/>
  <text x="14" y="140" font-size="16" class="soft">write the rule down</text>
  <text x="14" y="162" font-size="16" class="soft">before you see a score</text>
</svg>
</figure>

It works like a load test. A vendor's benchmark tells you which databases to try, and your own traffic tells you which to buy. The comparison stops at the result: a load test gives milliseconds, while 32 questions give a few wins and losses that luck could explain.

<predict-q id="i-ties" kind="number" answer="8">

A new model places 6 questions better and 2 worse. The other 24 are equal. How many questions say anything about which model is better?

<div slot="reveal">

**8.** The 24 ties fit both answers. So a test of 32 questions is really a test of 8. If the models were equally good, each of the 8 would be a coin flip.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="32 questions: 24 are ties, 6 are better, 2 are worse. Only the 8 count. A fair coin splits 8 at least this unevenly 29 times in 100.">
  <text x="14" y="34" font-size="18">32 questions = 24 ties + 6 better + 2 worse</text>
  <path class="ink no" d="M154 29 L220 26"/>
  <path class="ink hl" d="M242 42 Q320 50 404 41"/>
  <text x="14" y="86" font-size="19">8 coin flips: 6 to 2 or worse?</text>
  <text x="300" y="86" font-size="19">29 in 100</text>
  <text x="14" y="124" font-size="16" class="soft">not rare. so not proof.</text>
</svg>
</figure>

The second half of the choice is **size**. A vector of 768 numbers costs twice the memory of one with 384, in every index and every backup. Some models are trained so that the *first* numbers carry the most. These are [[Matryoshka embeddings|matryoshka-embedding]], after the nested dolls. You may keep the first 256, or the first 64, and throw the rest away.

## Code along

Already loaded: `MODELS`, the three names `minilm`, `e5` and `nomic`. `asks("practice")` gives the questions. `scores(model, q)` gives a dictionary from piece id to cosine. `place(order, q)` gives the place of the first right piece in a list of ids.

### Step 1: score a model

<py-cell id="s1-score" title="Step 1 · three models, 32 questions" uses="handbook,handbook_long,agentic_search,pieces,three_models,embed_lab">
<script type="text/x-python" data-part="starter">
practice = asks("practice")

def places_of(model, questions):
    found = []
    for q in questions:
        score = scores(model, q)                        # {piece id: cosine}
        order = sorted(score, key=lambda i: ____)       # best piece first
        found.append(place(order, q))
    return found

def mean_reciprocal(places):
    return ____                                         # the mean of 1 / place

for model in MODELS:
    p = places_of(model, practice)
    print(f"{model:7} MRR {mean_reciprocal(p):.3f}   first {p.count(1)}   in five {sum(x <= 5 for x in p)}")
</script>
<script type="text/x-python" data-part="solution">
practice = asks("practice")

def places_of(model, questions):
    found = []
    for q in questions:
        score = scores(model, q)                        # {piece id: cosine}
        order = sorted(score, key=lambda i: -score[i])  # best piece first
        found.append(place(order, q))
    return found

def mean_reciprocal(places):
    return sum(1 / p for p in places) / len(places)     # the mean of 1 / place

for model in MODELS:
    p = places_of(model, practice)
    print(f"{model:7} MRR {mean_reciprocal(p):.3f}   first {p.count(1)}   in five {sum(x <= 5 for x in p)}")
</script>
<script type="text/x-python" data-part="check">
_p = places_of("minilm", practice)
assert _p[0] == 1, f"For the first question MiniLM has a right piece at place 1. Yours: {_p[0]}. The highest cosine must come first, and sorted() puts the smallest key first: use -score[i]."
assert abs(mean_reciprocal([1, 2, 4]) - 7 / 12) < 1e-9, f"For the places 1, 2 and 4 the answer is (1 + 0.5 + 0.25) / 3 = 0.583. Yours: {mean_reciprocal([1, 2, 4])}. Turn each place into 1 / place first, then take the mean."
assert abs(mean_reciprocal(places_of("nomic", practice)) - 0.864) < 0.001, "Nomic should come out at 0.864 on practice. Keep the loop as it was."
</script>
<div data-hint><code>sorted</code> puts the smallest key first, and you want the highest cosine first: <code>-score[i]</code>.</div>
<div data-hint><code>sum(1 / p for p in places) / len(places)</code></div>
</py-cell>

Practice says Nomic 0.864, E5 0.830, MiniLM 0.814. It is tempting to stop here and announce a winner.

### Step 2: compare question by question

<py-cell id="s2-pairs" title="Step 2 · better, worse, equal" uses="handbook,handbook_long,agentic_search,pieces,three_models,embed_lab" needs="s1-score">
<script type="text/x-python" data-part="starter">
def compare(old, new):
    """Two lists of places for the same questions. A smaller place is better."""
    better = sum(____ for o, n in zip(old, new))
    worse  = sum(____ for o, n in zip(old, new))
    return better, worse

base = places_of("minilm", practice)
for model in ("e5", "nomic"):
    b, w = compare(base, places_of(model, practice))
    print(f"{model:6} better {b}   worse {w}   equal {len(base) - b - w}")
</script>
<script type="text/x-python" data-part="solution">
def compare(old, new):
    """Two lists of places for the same questions. A smaller place is better."""
    better = sum(n < o for o, n in zip(old, new))
    worse  = sum(n > o for o, n in zip(old, new))
    return better, worse

base = places_of("minilm", practice)
for model in ("e5", "nomic"):
    b, w = compare(base, places_of(model, practice))
    print(f"{model:6} better {b}   worse {w}   equal {len(base) - b - w}")
</script>
<script type="text/x-python" data-part="check">
_g = compare([5, 1, 3, 2], [1, 1, 4, 1])
assert _g != (1, 2), "You have better and worse the wrong way round. Place 1 is the top, so a question got better when the new place is SMALLER: n < o."
assert _g == (2, 1), f"From places 5, 1, 3, 2 to 1, 1, 4, 1: two questions got better, one worse, one is equal. Yours: {_g}. An equal place counts for neither, so use < and >, not <= and >=."
</script>
<div data-hint>In Python <code>True</code> counts as 1, so <code>sum</code> can add up comparisons.</div>
<div data-hint>Better is <code>n &lt; o</code>. Worse is <code>n &gt; o</code>.</div>
</py-cell>

E5: 6 better, 5 worse. Nomic: 6 better, 2 worse. In both cases more than 20 questions said nothing.

### Step 3: apply the rule

This is the rule we wrote down before the two new models ran:

> Start from the cheapest model: the fewest numbers per vector, then the smallest file. That is MiniLM. A challenger replaces it only if it places more questions better than worse on practice, and a fair coin would split that unevenly **less than 5 times in 100**. Only then look at the held-out questions.

This is a [[sign test|sign-test]]. `math.comb(n, k)` counts the ways to get exactly `k` heads in `n` flips.

<py-cell id="s3-rule" title="Step 3 · could a coin do this?" uses="handbook,handbook_long,agentic_search,pieces,three_models,embed_lab" needs="s1-score,s2-pairs">
<script type="text/x-python" data-part="starter">
import math

def decide(better, worse, limit=0.05):
    n = ____                                    # how many questions count? Ties do not
    most = max(better, worse)
    one_side = sum(math.comb(n, k) for k in range(most, n + 1)) / 2 ** n
    chance = min(1.0, 2 * one_side)             # uneven in either direction
    replace = ____                              # two conditions. Read the rule again
    return chance, replace

for model in ("e5", "nomic"):
    b, w = compare(base, places_of(model, practice))
    chance, replace = decide(b, w)
    print(f"{model:6} {b} to {w}: a coin does this {100 * chance:.0f} times in 100.  Replace MiniLM? {replace}")
</script>
<script type="text/x-python" data-part="solution">
import math

def decide(better, worse, limit=0.05):
    n = better + worse                          # how many questions count? Ties do not
    most = max(better, worse)
    one_side = sum(math.comb(n, k) for k in range(most, n + 1)) / 2 ** n
    chance = min(1.0, 2 * one_side)             # uneven in either direction
    replace = better > worse and chance < limit # two conditions. Read the rule again
    return chance, replace

for model in ("e5", "nomic"):
    b, w = compare(base, places_of(model, practice))
    chance, replace = decide(b, w)
    print(f"{model:6} {b} to {w}: a coin does this {100 * chance:.0f} times in 100.  Replace MiniLM? {replace}")
</script>
<script type="text/x-python" data-part="check">
_c, _r = decide(6, 2)
assert abs(_c - 74 / 256) < 1e-9, f"For 6 against 2, eight questions count, and the chance is 74/256 = 0.289. Yours: {_c:.3f}. n is better + worse, without the ties."
assert not _r, "0.289 is far above the limit of 0.05, so 6 against 2 must not replace the old model."
assert decide(9, 1)[1], f"9 against 1 has a chance of {decide(9, 1)[0]:.3f}, below 0.05, and the new model is ahead: that replaces the old one."
assert not decide(1, 9)[1], "1 against 9 is just as rare, but here the new model is WORSE. Test better > worse as well."
</script>
<div data-hint>Only the questions that differ count: <code>better + worse</code>.</div>
<div data-hint><code>better &gt; worse and chance &lt; limit</code></div>
</py-cell>

**Nobody wins.** A coin gives E5's 6 to 5 every time or close to it (100 in 100), and Nomic's 6 to 2 in 29 of 100. The rule keeps MiniLM.

Now the held-out questions, which the rule did not use:

| Held out, 32 questions | MRR | First | In five | Against MiniLM | Coin |
|---|---|---|---|---|---|
| MiniLM | 0.737 | 21 | 26 | | |
| E5 | **0.859** | 25 | 30 | 8 better, 3 worse | 23 in 100 |
| Nomic | 0.830 | 25 | 29 | 8 better, 4 worse | 39 in 100 |

Read both halves honestly. Each challenger has the higher MRR on both, so there is a lean towards them. Neither passes the test on either half. And the two challengers changed places: Nomic led on practice, E5 leads here. We can say "probably not worse than MiniLM". We cannot say which is best, and 32 questions were too few to ask.

### Step 4: cut the vectors

Nomic's vectors have 768 numbers. Keep the first few, then scale what is left back to length 1, so that a dot product is a cosine again.

<py-cell id="s4-cut" title="Step 4 · 768 numbers, then 64" uses="handbook,handbook_long,agentic_search,pieces,three_models,embed_lab">
<script type="text/x-python" data-part="starter">
import math

def shorten(vector, size):
    kept = ____                                          # the first `size` numbers
    length = math.sqrt(sum(x * x for x in kept))
    return ____                                          # the same direction, length 1

print("by hand:", shorten([0.6, 0.0, 0.8], 2), shorten([3.0, 4.0, 12.0], 2))
practice = asks("practice")
for size in (768, 256, 64):
    store = {i: shorten(v, size) for i, v in vectors("nomic", "pieces").items()}
    found = []
    for q in practice:
        question = shorten(vectors("nomic", "questions")[q["id"]], size)
        found.append(place(sorted(store, key=lambda i: -dot(question, store[i])), q))
    print(f"{size:4} numbers  {size * 4:5} bytes  MRR {mrr(found):.3f}  in five {within(found, 5)}")
</script>
<script type="text/x-python" data-part="solution">
import math

def shorten(vector, size):
    kept = vector[:size]                                 # the first `size` numbers
    length = math.sqrt(sum(x * x for x in kept))
    return [x / length for x in kept]                    # the same direction, length 1

print("by hand:", shorten([0.6, 0.0, 0.8], 2), shorten([3.0, 4.0, 12.0], 2))
practice = asks("practice")
for size in (768, 256, 64):
    store = {i: shorten(v, size) for i, v in vectors("nomic", "pieces").items()}
    found = []
    for q in practice:
        question = shorten(vectors("nomic", "questions")[q["id"]], size)
        found.append(place(sorted(store, key=lambda i: -dot(question, store[i])), q))
    print(f"{size:4} numbers  {size * 4:5} bytes  MRR {mrr(found):.3f}  in five {within(found, 5)}")
</script>
<script type="text/x-python" data-part="check">
_s = shorten([3.0, 4.0, 12.0], 2)
assert len(_s) == 2, f"Keep 2 numbers of the 3. Yours has {len(_s)}. A slice does it: vector[:size]."
assert _s != [4.0, 12.0] and abs(_s[0] / _s[1] - 0.75) < 1e-9, f"Keep the FIRST numbers, not the last: 3 and 4 here. Yours: {_s}."
assert abs(math.sqrt(sum(x * x for x in _s)) - 1) < 1e-9, f"3 and 4 have length 5, so the answer is 0.6 and 0.8. Yours: {_s}. Divide each number by the length of what you KEPT."
</script>
<div data-hint>A slice: <code>vector[:size]</code>.</div>
<div data-hint><code>[x / length for x in kept]</code></div>
</py-cell>

From 3,072 bytes to 256, a twelfth, and MRR went from 0.864 to 0.824. The right piece is in the first five as often as before, 30 times. On the held-out half the cut costs more: 0.830 becomes 0.762, and 29 becomes 26. At 256 numbers we saw no loss there: 0.851. So 64 is a gamble, and 256 looks safe on this library.

<figure class="hand-note">
<svg viewBox="0 0 440 168" role="img" aria-label="A Nomic vector of 768 numbers. Keep the first 256, or the first 64, then scale back to length 1.">
  <path class="ink" d="M14 24 L426 24 L426 54 L14 54 Z"/>
  <path class="ink hl" d="M14 24 L151 24 L151 54 L14 54 Z"/>
  <path class="ink" d="M48 24 L48 54"/>
  <text x="20" y="78" font-size="16">64</text>
  <text x="110" y="78" font-size="16">256</text>
  <text x="388" y="78" font-size="16">768</text>
  <text x="14" y="114" font-size="20">keep the first, then scale to length 1</text>
  <path class="ink hl" d="M150 122 Q240 128 330 121"/>
  <text x="14" y="150" font-size="16" class="soft">only if the model was trained for it</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a new model, the old cutoff.** Your service hides pieces with a cosine below 0.35, a number somebody chose with MiniLM. For the 32 practice questions there are 32 × 82 = 2,624 scores, and with MiniLM 146 of them pass. You switch to E5 and embed everything again, correctly.

<predict-q id="b1-p" kind="choice">

How many of the 2,624 scores pass now?

- About the same, 100 to 200
- None
- <span data-correct>All of them</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one cutoff, three models" uses="handbook,handbook_long,agentic_search,pieces,three_models,embed_lab">
<script type="text/x-python" data-part="starter">
CUTOFF = 0.35
for model in MODELS:
    every = [s for q in asks("practice") for s in scores(model, q).values()]
    passed = sum(s >= CUTOFF for s in every)
    print(f"{model:7} lowest {min(every):5.2f}   highest {max(every):.2f}   pass {passed} of {len(every)}")
</script>
</py-cell>

<div slot="why">

**All 2,624.** E5's lowest score, for the worst pair in the library, is 0.69. Its page says so: scores lie "around 0.7 to 1.0", and that is "a known and expected behavior", because "what matters is the relative order of the scores". With Nomic 2,611 pass.

The search still works, because it only sorts. The cutoff has silently stopped working, and [Saying "I don't know"](#/l/9-rag/saying-i-dont-know) depends on it. A cutoff belongs to one model. Choose it again with every new model, and keep it beside the model's name in the configuration.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: cut a model that was not trained for it.** Nomic at 64 numbers placed 3 practice questions better and 3 worse than its own full vectors. MiniLM's page says nothing about cutting. Keep its first 64 of 384 anyway.

<predict-q id="b2-p" kind="choice">

What happens to MiniLM's 32 practice questions?

- About the same: 3 better, 3 worse
- <span data-correct>1 better, 13 worse</span>
- All 32 worse

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the wrong doll" uses="handbook,handbook_long,agentic_search,pieces,three_models,embed_lab">
<script type="text/x-python" data-part="starter">
practice = asks("practice")
for model in ("nomic", "minilm"):
    full, small = places(model, practice), places(model, practice, size=64)
    b, w = better_worse(full, small)
    print(f"{model:7} MRR {mrr(full):.3f} -> {mrr(small):.3f}   better {b}   worse {w}   coin {coin_chance(b, w):.3f}")
</script>
</py-cell>

<div slot="why">

**1 better, 13 worse, and MRR falls from 0.814 to 0.645.** A coin does that 2 times in 1,000. This is what a clear result looks like, so 32 questions can show a big effect. They could not show a small one in step 3.

No error was raised. A cut vector is a valid vector. MiniLM's training never asked the first 64 numbers to work alone, so the meaning is spread over all 384. Nomic's training did.

</div>
</break-it>

## In real models

What we expect to last:

- **A scoreboard makes a shortlist.** It averages many texts that are not yours, and one average hides large differences between tasks.
- **The vector size is a running cost.** You pay for embedding once per text, and for memory every day.
- **A model comes with a recipe:** which prefix, which way of averaging, which cutoff. The recipe is part of the model.
- **Changing the model later is a migration.** Every piece must be embedded again, and old and new vectors must never be compared. [Keeping an index in sync](#/l/9-rag/keeping-an-index-in-sync) builds the switch.

<right-now checked="2026-12-26">

**The three models, on their own pages and on MTEB's English v2 board** (41 tasks, 10 of them retrieval). <claim-tag kind="documented"></claim-tag>

| | MiniLM | E5 small | Nomic v1.5 |
|---|---|---|---|
| Numbers per vector | 384 | 384 | 768, may be cut |
| Parameters | 23 million | 33 million | 137 million |
| 8-bit file we ran | 23 MB | 34 MB | 137 MB |
| Reads at most (tokens) | 256 | 512 | 8,192 |
| Language on its page | English | "only works for English texts" | English |
| Prefix needed | none | `query: ` and `passage: ` | `search_query: ` and `search_document: ` |
| Retrieval, average | 42.92 | **48.46** | 47.97 |
| … on ArguAna | 50.2 | 41.8 | **52.0** |
| … on TREC-COVID | 47.2 | **74.4** | 63.4 |
| … on CQADupstack Unix | **41.3** | 36.0 | 36.8 |

Each of the three wins one of the last three rows. The top entry of the board, `jcorners/ingot-8b-r3`, has a retrieval average of 70.00, with 7.6 billion parameters and 4,096 numbers per vector.

**Hosted models, per million tokens.** OpenAI `text-embedding-3-small`: $0.02, 1,536 numbers. Voyage `voyage-4-lite` $0.02, `voyage-4` $0.06, `voyage-4-large` $0.12. We ran none of these: the page has no result for them. [Embeddings](#/l/0-start/embeddings-map) lists more vendors.

**Cutting is a normal option.** OpenAI: "developers can shorten embeddings (that is, remove some numbers from the end of the sequence)", with the `dimensions` setting. Its example cuts `text-embedding-3-large` from 3,072 to 256.

Sources: [MTEB English v2](https://mteb-leaderboard.hf.space/benchmark/MTEB-eng-v2) · [E5](https://huggingface.co/intfloat/e5-small-v2) · [Nomic](https://huggingface.co/nomic-ai/nomic-embed-text-v1.5) · [OpenAI guide](https://developers.openai.com/api/docs/guides/embeddings) · [OpenAI pricing](https://developers.openai.com/api/docs/pricing) · [Voyage pricing](https://docs.voyageai.com/docs/pricing)

</right-now>

One team let its time limit make the shortlist. Decide what you would do before you open the card.

<wild-card id="swiggy-small-embedding-models" ask></wild-card>

**What to do with this as an engineer**

1. Collect questions first. Fifty real ones from your logs, with the right piece marked, are worth more than any scoreboard.
2. Rule models out before you score them: language, licence, input length, where the data may go, time per query. Then take two or three of the names that are left from a scoreboard.
3. Test the cheapest candidate as the one to beat. Compare in pairs, with the rule written down.
4. If nothing wins, say so. Then keep what you have, or choose on cost. A better gain may wait elsewhere: on our held-out questions with one fact, [reranking](#/l/9-rag/reranking) lifted MRR from 0.774 to 0.875.

## Go deeper

### What is a prefix for?

E5 and Nomic were trained with a few words in front of every text that say what it is: a question, or a document. A short question and a long answer look different, and the prefix lets one model treat them differently. This is a [[task prefix|task-prefix]]. Some vendors add it for you. Voyage takes `input_type`, and for a query it puts "Represent the query for retrieving supporting documents: " in front.

E5's page asks: do I need it? "Yes, this is how the model is trained, otherwise you will see a performance degradation." We left it off the questions and kept it on the pieces, as a bug would:

| MRR | Practice, with | Practice, without | Held out, with | Held out, without |
|---|---|---|---|---|
| E5 | 0.830 | 0.821 | 0.859 | 0.820 |
| Nomic | 0.864 | 0.822 | 0.830 | 0.851 |

For E5, no question got better, while 2 practice questions and 3 held-out questions got worse. For Nomic it went down on one half and up on the other. We also recorded both models with no prefix at all, on questions and pieces. There Nomic reached 0.883 on held out, the best held-out score of anything we ran, against its page's advice. (Those piece vectors are not on this page, to keep it small.) Our test is too small to see this bug. So do not rely on a quality score to catch it. Test the string: assert that every text sent to the model starts with the right prefix.

### Why the first numbers can stand alone

An embedding model is trained with pairs. A question and its answer should be close, and other texts further away. The training loss, one number that says how wrong the model is, is computed from the full vectors. Nothing in it cares about the order of the numbers, so the first 64 are any 64.

Matryoshka training computes the same loss several times, on the first 64 numbers, the first 128, and so on up to all of them, and adds the results:

$$L = L(z_{1..64}) + L(z_{1..128}) + L(z_{1..256}) + L(z_{1..512}) + L(z_{1..768})$$

The first 64 numbers appear in all five terms, and the last 256 in only one. So training presses the most useful differences into the front. The paper calls this "coarse-to-fine", and says it "imposes no additional cost during inference and deployment". The sizes here are the five that Nomic's page reports. The page gives these averages over all of MTEB: 62.28 at 768, 61.96 at 512, 61.04 at 256, 59.34 at 128 and 56.10 at 64. The loss grows as the vector shrinks. Our own rows are noisier, because 32 questions are few.

| Nomic, MRR | 768 | 512 | 256 | 128 | 64 |
|---|---|---|---|---|---|
| Practice | 0.864 | 0.831 | 0.857 | 0.845 | 0.824 |
| Held out | 0.830 | 0.839 | 0.851 | 0.813 | 0.762 |

One detail of the recipe: Nomic's page subtracts the mean of a vector's own numbers and rescales (`layer_norm`) *before* cutting. Our recording did that step already.

**What if you forget to scale back to length 1?** We tried it on practice at 64 numbers. MRR was 0.825 where the right way has 0.824. The cut pieces all had similar lengths, 0.34 to 0.41, so the order hardly moved. But the numbers are no longer cosines, so every cutoff is wrong. OpenAI's guide gives the same warning: after cutting by hand, "you need to be sure to normalize".

### How many questions would have been enough?

Suppose Nomic's ratio on practice, 6 better to 2 worse in 32 questions, is the truth. With twice the questions you would expect 12 to 4. When does the rule fire?

<py-cell id="d1-enough" title="Exercise · size the test before you run it" uses="handbook,handbook_long,agentic_search,pieces,three_models,embed_lab">
<script type="text/x-python" data-part="starter">
def questions_needed(better, worse, asked, limit=0.05):
    times = 1
    while ____:                                # the split, `times` as large, is still not rare enough
        times += 1
    return ____                                # how many questions is that?

for times in (1, 2, 3):
    print(f"{32 * times:4} questions: {6 * times} to {2 * times}, coin {coin_chance(6 * times, 2 * times):.3f}")
print("needed at 6 to 2 in 32:", questions_needed(6, 2, 32))
print("needed at 8 to 4 in 32:", questions_needed(8, 4, 32))
</script>
<script type="text/x-python" data-part="solution">
def questions_needed(better, worse, asked, limit=0.05):
    times = 1
    while coin_chance(better * times, worse * times) >= limit:      # still not rare enough
        times += 1
    return asked * times                                            # how many questions is that?

for times in (1, 2, 3):
    print(f"{32 * times:4} questions: {6 * times} to {2 * times}, coin {coin_chance(6 * times, 2 * times):.3f}")
print("needed at 6 to 2 in 32:", questions_needed(6, 2, 32))
print("needed at 8 to 4 in 32:", questions_needed(8, 4, 32))
</script>
<script type="text/x-python" data-part="check">
_n = questions_needed(6, 2, 32)
assert _n != 24, "24 is the number of questions that differ, 18 + 6. The ties have to be asked too: return asked * times."
assert _n == 96, f"At 6 to 2 in every 32 the rule fires at 18 to 6, which is 96 questions. Yours: {_n}. Go on while the chance is still at or above the limit."
assert questions_needed(13, 1, 32) == 32, "13 to 1 is rare enough at once, so 32 questions do."
</script>
<div data-hint><code>coin_chance(better * times, worse * times)</code> gives the chance. Repeat while it is <code>&gt;= limit</code>.</div>
<div data-hint>All questions count here, ties too: <code>asked * times</code>.</div>
</py-cell>

Three times as many: 96. And that is an average case. With luck against you, 96 can still fail. For a smaller difference, such as 8 to 4, the number rises to 128. So decide first how small a gain you care about. If a gain is too small for a hundred questions to show, ask whether a user would notice it.

### Two tests, two answers

The sign test counts who won and forgets by how much. The [[bootstrap]] keeps the size: draw 32 questions again and again from your own 32, with repeats, and look at the spread of the MRR difference. For E5 against MiniLM:

| | Difference in MRR | Middle 95% of 2,000 draws |
|---|---|---|
| Practice | +0.016 | −0.082 to +0.111 |
| Held out | +0.122 | **+0.023** to +0.231 |

On held out this range is above zero, while the sign test shrugs (23 in 100). Some of the gain comes from a few large jumps: one question went from place 34 to 1, two from place 6 to 1.

So was our rule too strict? Perhaps. But we chose it before the run, and on the practice half both methods say "not shown". To swap the test after seeing which one gives the nicer answer is how people fool themselves. The honest next step is new questions, because both halves are used up now. [Comparing two versions](#/l/11-evals/comparing-two-versions) goes further.

The same trap has a second form. This lesson has more than twenty rows of model, size and prefix. The best row of a long table is partly the luckiest one. Never report it without a fresh test.

### What it costs

Two bills, and the second one repeats.

<py-cell id="d2-bill" title="Exercise · the two bills">
<script type="text/x-python" data-part="starter">
def bills(pieces, tokens_each, price_per_million, size):
    embed_once = ____                          # dollars to embed every piece
    gigabytes = ____                           # 4 bytes per number. One gigabyte is 1e9 bytes
    return embed_once, gigabytes

for name, price, size in [("OpenAI 3-small", 0.02, 1536), ("the same, cut to 512", 0.02, 512),
                          ("voyage-4-large", 0.12, 1024)]:
    dollars, gb = bills(1_000_000, 400, price, size)
    print(f"{name:22} ${dollars:6.2f} once   {gb:5.2f} GB of vectors")
</script>
<script type="text/x-python" data-part="solution">
def bills(pieces, tokens_each, price_per_million, size):
    embed_once = pieces * tokens_each / 1e6 * price_per_million     # dollars to embed every piece
    gigabytes = pieces * size * 4 / 1e9        # 4 bytes per number. One gigabyte is 1e9 bytes
    return embed_once, gigabytes

for name, price, size in [("OpenAI 3-small", 0.02, 1536), ("the same, cut to 512", 0.02, 512),
                          ("voyage-4-large", 0.12, 1024)]:
    dollars, gb = bills(1_000_000, 400, price, size)
    print(f"{name:22} ${dollars:6.2f} once   {gb:5.2f} GB of vectors")
</script>
<script type="text/x-python" data-part="check">
_d, _g = bills(2_000_000, 500, 0.10, 256)
assert abs(_d - 100) < 1e-6, f"2 million pieces of 500 tokens are 1,000 million tokens. At $0.10 per million that is $100. Yours: {_d}. The price is for a MILLION tokens."
assert abs(_g - 2.048) < 1e-6, f"2 million × 256 numbers × 4 bytes = 2.048 GB. Yours: {_g}. Did you count 4 bytes per number, and divide by 1e9?"
</script>
<div data-hint>Tokens: <code>pieces * tokens_each</code>. Divide by <code>1e6</code>, then multiply by the price.</div>
<div data-hint><code>pieces * size * 4 / 1e9</code></div>
</py-cell>

A million pieces of 400 tokens cost $8.00 with the $0.02 model and $48.00 with the $0.12 one. Once. The vectors take 6.14 GB at 1,536 numbers and 2.05 GB at 512, and a fast index keeps them in memory. Even a sixfold price gap is $40 here. What a new model really costs is the work: run the job, build a second index, choose the cutoff again, and test. We did not measure the time of our three models. You should: the question is embedded while a user waits.

### Fewer numbers, or smaller numbers?

Cutting drops numbers. The other way is to store each number in one byte, not four. Our recording does exactly that, to keep this page small. We compared it with the unrounded vectors: at full size at most 2 of 32 places moved, MiniLM's practice MRR went from 0.820 to 0.814, and the rule gave the same decision. The two ways combine: 256 numbers of one byte are 256 bytes, the same as 64 numbers of four. [Product quantization](#/l/9-rag/product-quantization) goes further still.

### Common bugs, and how to find them

| Symptom | Usual cause | Check |
|---|---|---|
| Results are noise after an upgrade | Old pieces, new questions | Store the model's name with each vector and count the names |
| "I don't know" never happens any more | The old cutoff on a new model | Print the lowest and highest score of 1,000 random pairs |
| A little worse than the page promises | A missing prefix, the wrong averaging | Repeat the example on the model's page and compare the numbers |
| Good on short pieces, poor on long ones | Text beyond the input limit is dropped | Count the tokens of the longest piece |
| Fine at 768, poor at 128 | A model not trained for cutting | Look for the word Matryoshka on its page |
| The winner changes with every run | Too few questions | Count better and worse, not averages |

### In production

- **Keep the comparison as a script.** There will be another model. With pieces, questions and rule in the repository, testing it is one more run.
- **Choose on the whole pipeline.** If you use [hybrid search](#/l/9-rag/hybrid-search) or a reranker, compare models behind them. A model that finds other pieces than BM25 can help more than a stronger one that finds the same.
- **Pin the version.** For an open model, a commit. For a hosted one, the exact name, and an alert for its shutdown date.
- **Ask where the text goes.** A hosted model reads every document you own. That can settle the choice before any score does.

### Harder exercises

1. Compare E5 with Nomic directly, on both halves. What does `decide` say, and which would you deploy if you already ran neither?
2. Fuse the rankings of two models with reciprocal rank fusion. Does the pair beat both? Choose on practice, and count how many ideas you tried.
3. Write ten questions about your own documents in the words your users use, and ten in the words of the documents. Predict which group separates models more. [Keyword against semantic](#/l/9-rag/keyword-vs-semantic) has a reason to expect one answer.

### Interview questions

**How do you choose an embedding model?** Rule out by language, licence, input length and latency. Take two or three from a scoreboard. Run them on your own labelled questions, compare in pairs against the cheapest, and use a rule fixed in advance. Then confirm on held-out questions.

**A model is 5 points higher on MTEB. Do you switch?** Not on that alone. Our E5 was 5.5 points ahead there, and 6 to 5 on our practice questions. A switch means embedding everything again.

**What is a Matryoshka embedding?** A vector whose first part is a usable embedding by itself, because the training loss was also computed on the first part. You cut, scale to length 1, and save memory. An ordinary model loses far more: MiniLM fell from 0.814 to 0.645.

**You have 32 questions and the split is 6 to 2. What do you say?** That 8 questions differ and a coin does this 29 times in 100. The new model may be better. I would need about 96 questions at this ratio.

**What breaks when you change the model?** Every stored vector, every cutoff, the prefix code and the index settings. None of them raises an error if the sizes match.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="8 questions; not enough">

A new model places 6 of 32 questions better, 2 worse, and the rest equal. How many questions count, and is it enough to switch under a 5-in-100 rule?

<div slot="answer">

Eight. The ties say nothing. A fair coin splits 8 at least that unevenly 29 times in 100, so it is not enough. At the same ratio you would need about 96 questions.

</div>
</recall-q>
<recall-q id="r2">

You cut vectors from 768 to 256 numbers. What are the two steps, and what must be true of the model?

<div slot="answer">

Keep the first 256 numbers, then divide by their length so it is 1 again. Do it to questions and pieces alike. The model must have been trained for it (Matryoshka). MiniLM was not, and at 64 numbers it lost 13 of 32 questions and gained 1.

</div>
</recall-q>
<recall-q id="r3">

You move to a new embedding model and embed everything again. Name two other things that must change with it.

<div slot="answer">

The cutoff: E5's lowest score is 0.69, so an old cutoff of 0.35 lets everything through. And the recipe: the prefixes for questions and documents. Neither raises an error when it is wrong.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="mteb-leaderboard,mteb-paper-2022,matryoshka-paper-2022,hf-matryoshka-intro,nomic-embed-v15-card,e5-small-v2-card,openai-embeddings-guide"></res-list>
