---
id: 1-neural-networks/probability
title: Probability
build: Next-word probabilities from twenty phrases, in four small functions. One turns counts into a distribution, one draws from it, one answers "given this word, what comes next", and one takes the average that a random process settles on.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["next-token-prediction", "count-table-language-model"]
widget: probability
sources:
  - Goodfellow, Bengio and Courville, Deep Learning, chapter 3 | https://www.deeplearningbook.org/contents/prob.html | 2016
  - Python documentation, random | https://docs.python.org/3/library/random.html | opened 2026-12-26
  - Liu et al., G-Eval: NLG Evaluation using GPT-4 with Better Human Alignment | https://arxiv.org/abs/2303.16634 | 2023-03-29
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
---

A language model's output is a list of probabilities. To read it, pick from it or judge it, you need four ideas from school maths, and all four are short functions. A probability is a count divided by a total. A distribution is a list of them that adds up to 1. Sampling is a walk along that list. "Given" is a filter.

You will write each one as code first. The symbol comes after, as a short name for code you already have.

### What runs on this page

- **Twenty two-word phrases** such as `the cat`. We typed them so that you can check every answer by hand. They are not a measurement of English.
- **Your own functions**, in plain Python. No model runs, except in one optional box under "In real models" that loads a small real one.

## Predict

Here are the twenty phrases, counted. Each row is a first word, each column the word after it.

| | `cat` | `dog` | `door` | total |
|---|---|---|---|---|
| **`the`** | 6 | 2 | 4 | 12 |
| **`a`** | 2 | 5 | 1 | 8 |
| **total** | 8 | 7 | 5 | 20 |

<predict-q id="p-cat" kind="number" answer="0.5" accept="0.5|.5|50%|1/2|6/12" tolerance="0.001">

You see the word `the`. Going by this table, how likely is `cat` to come next? Answer with a number between 0 and 1.

<div slot="reveal">

**0.5.** Only the row of `the` matters now: 12 phrases, and 6 of them go on with `cat`. 6 ÷ 12 = 0.5.

Two other answers divide the same 6 by another total. 6 ÷ 20 = 0.3 is the chance that a phrase is `the cat`, before you have seen anything. 6 ÷ 8 = 0.75 is the chance that the first word was `the`, once you know the second is `cat`. One count, three questions. Which total you divide by *is* the question.

</div>
</predict-q>

## Play

The same table, live. Three things to try:

1. Switch between **after "the"** and **first word, when "cat" follows**. The count for `the cat` stays 6. Watch what it is divided by.
2. Drag **r** slowly from 0 to 1. The word it lands on is the word that is picked. How long is each word's stretch of the line?
3. Press **Draw 1,000** a few times. How close do the shares come to the probabilities?

<prob-table id="pt"></prob-table>

The player takes your table, your question and your `r`, one step at a time. It stops twice to ask you something.

<flow-player flow="count-to-draw" input-from="#pt" title="From counts to one picked word"></flow-player>

## The idea

### A distribution is a list that adds up to 1

Take the row of `the`: `[6, 2, 4]`. Divide each number by the total, 12, and you get `[0.5, 0.167, 0.333]`. Dividing by the total is called to [[normalise]].

The result is a [[probability distribution|probability-distribution]]: one number for each possible outcome, none below 0, adding up to 1. **1** means certain and **0** means it cannot happen. Adding up to 1 says that exactly one of the listed things will happen. It is an invariant, like a set of shares that must cover the whole company, and you can assert it.

In writing, `P(cat) = 0.5` is a lookup: `probs["cat"]` is `0.5`. The `P` stands for "the probability of".

### Sampling is a walk along a line

Lay the three probabilities end to end on a line from 0 to 1. Draw a random number `r` between 0 and 1. The word whose stretch holds `r` is picked. A word with probability 0.5 owns half of the line, so it is picked about half the time. This is weighted load balancing: the same trick that sends half of the traffic to one server.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="A line from 0 to 1. cat owns 0 to 0.5, dog owns 0.5 to 0.667, door owns 0.667 to 1. A random number r of 0.6 lands on dog.">
  <path class="ink" d="M20 70 L420 70 M20 58 L20 82 M220 58 L220 82 M287 58 L287 82 M420 58 L420 82"/>
  <text x="100" y="52" font-size="20">cat</text>
  <text x="236" y="52" font-size="20">dog</text>
  <text x="334" y="52" font-size="20">door</text>
  <text x="14" y="104" font-size="16">0</text>
  <text x="208" y="104" font-size="16">0.5</text>
  <text x="270" y="104" font-size="16">0.667</text>
  <text x="414" y="104" font-size="16">1</text>
  <path class="ink hl" d="M260 132 L260 76 M253 86 L260 74 L267 86"/>
  <text x="272" y="136" font-size="18">r = 0.6 picks dog</text>
</svg>
</figure>

### "Given" is a filter

[[Conditional probability|conditional-probability]] is the probability of one thing *given* that you already know another. In code: keep the rows that fit what you know, then normalise what is left.

It is written `P(cat | the) = 0.5`. Read the bar as "given". What you want stands before it, and what you know stands after it. That is the reverse of a function signature, where the input comes first.

<predict-q id="p-direction" kind="number" answer="0.75" accept="0.75|.75|75%|3/4|6/8" tolerance="0.001">

Now the other way round. What is `P(the | cat)`?

<div slot="reveal">

**0.75.** Keep the phrases that end in `cat`: there are 8. Of those, 6 start with `the`. 6 ÷ 8 = 0.75, while `P(cat | the)` was 0.5. Swapping the two sides asks a different question.

</div>
</predict-q>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="P of cat given the is a half: 6 of the 12 phrases with the. P of the given cat is three quarters: 6 of the 8 phrases with cat. They are not the same number.">
  <text x="12" y="34" font-size="20">P(cat | the)</text>
  <text x="150" y="34" font-size="20">6 of 12</text>
  <text x="12" y="72" font-size="20">P(the | cat)</text>
  <text x="150" y="72" font-size="20">6 of 8</text>
  <path class="ink hl" d="M148 80 Q182 86 214 79"/>
  <text x="12" y="116" font-size="17" class="soft">what I want | what I know</text>
  <text x="12" y="158" font-size="19">P(a | b) = P(b | a)</text>
  <path class="ink no" d="M8 154 L196 146"/>
</svg>
</figure>

A language model is this one filter at a huge scale. Its input is the text so far, which is what you know. Its output is a distribution over the next token, given that text.

### The expected value is a weighted average

Suppose each outcome has a number attached: a cost, a score, a delay. Multiply each number by its probability and add the results. That is the [[expected value|expected-value]]: the average you would settle on over many draws.

<catch-up id="expected-value">

In this lesson: a model asked to rate an answer from 1 to 5 puts some probability on every rating. The expected value turns that list into one score.

</catch-up>

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `PAIRS`, the twenty phrases as `(first, next)`, and `WORDS`, which is `["cat", "dog", "door"]`.

### Step 1: counts to a distribution

<py-cell id="s1-normalise" title="Step 1 · normalise" uses="word_counts">
<script type="text/x-python" data-part="starter">
def normalise(counts):
    total = ____                       # what must every count be divided by?
    return [____ for c in counts]

after_the = normalise([6, 2, 4])
print(after_the)
print("adds up to", sum(after_the))
</script>
<script type="text/x-python" data-part="solution">
def normalise(counts):
    total = sum(counts)                # what must every count be divided by?
    return [c / total for c in counts]

after_the = normalise([6, 2, 4])
print(after_the)
print("adds up to", sum(after_the))
</script>
<script type="text/x-python" data-part="check">
_p = normalise([6, 2, 4])
assert abs(_p[0] - 2.0) > 1e-9, "You divided by the number of words, 3. Divide by how many phrases there are in the row: sum(counts), which is 12."
assert abs(_p[0] - 1.0) > 1e-9, "You divided by the largest count. Then the list adds up to 2, not 1. Divide by the total: sum(counts)."
assert abs(sum(_p) - 1) < 1e-9, f"The list must add up to 1. Yours adds up to {sum(_p)}. Divide each count by sum(counts)."
assert abs(_p[0] - 0.5) < 1e-9 and abs(_p[1] - 1 / 6) < 1e-9, f"Expected 6/12, 2/12 and 4/12. You returned {_p}. Do not round: rounded numbers may no longer add up to 1."
assert normalise([3, 1]) == [0.75, 0.25], f"normalise([3, 1]) should be [0.75, 0.25]. You returned {normalise([3, 1])}. Use the counts that were passed in, not the number 12."
</script>
<div data-hint>The total is <code>sum(counts)</code>.</div>
<div data-hint>Each count becomes <code>c / total</code>.</div>
</py-cell>

### Step 2: draw a word

Walk along the line. After each word, `running` is where that word's stretch ends.

<py-cell id="s2-pick" title="Step 2 · pick" uses="word_counts" needs="s1-normalise">
<script type="text/x-python" data-part="starter">
import random

def pick(words, probs, r):
    running = 0.0
    for word, p in zip(words, probs):
        running += ____                # this word's stretch ends here
        if ____:                       # r lies before that end
            return word

probs = normalise([6, 2, 4])
print("r = 0.6 picks", pick(WORDS, probs, 0.6))

rng = random.Random(1)                 # a fixed seed, so that you see the numbers in the text
draws = [pick(WORDS, probs, rng.random()) for _ in range(1000)]
for word, p in zip(WORDS, probs):
    print(f"{word:5} probability {p:.3f}   drawn {draws.count(word)} times in 1,000")
</script>
<script type="text/x-python" data-part="solution">
import random

def pick(words, probs, r):
    running = 0.0
    for word, p in zip(words, probs):
        running += p                   # this word's stretch ends here
        if r < running:                # r lies before that end
            return word

probs = normalise([6, 2, 4])
print("r = 0.6 picks", pick(WORDS, probs, 0.6))

rng = random.Random(1)                 # a fixed seed, so that you see the numbers in the text
draws = [pick(WORDS, probs, rng.random()) for _ in range(1000)]
for word, p in zip(WORDS, probs):
    print(f"{word:5} probability {p:.3f}   drawn {draws.count(word)} times in 1,000")
</script>
<script type="text/x-python" data-part="check">
_w, _p = ["cat", "dog", "door"], [0.5, 1 / 6, 1 / 3]
assert pick(_w, _p, 0.1) == "cat", f"r = 0.1 lies in cat's stretch, 0 to 0.5. You returned {pick(_w, _p, 0.1)!r}. Return the word as soon as r < running."
assert pick(_w, _p, 0.6) == "dog", f"r = 0.6 lies in dog's stretch, 0.5 to 0.667. You returned {pick(_w, _p, 0.6)!r}. Compare r with the running total, not with p alone: r < running."
assert pick(_w, _p, 0.9) == "door", f"r = 0.9 lies in door's stretch, 0.667 to 1. You returned {pick(_w, _p, 0.9)!r}. Does running grow by p each time?"
assert pick(["x", "y"], [0.0, 1.0], 0.0) == "y", "A word with probability 0 must never be picked, even when r is exactly 0. Use r < running, not r <= running."
</script>
<div data-hint>Each word adds its own probability to the running total: <code>running += p</code>.</div>
<div data-hint>The test is <code>r &lt; running</code>.</div>
</py-cell>

With this seed: `cat` 473 times, `dog` 173 and `door` 354. The probabilities promise 500, 167 and 333. A thousand draws come close, not exact. How close to expect is the subject of [Just enough statistics](#/l/11-evals/just-enough-statistics).

### Step 3: filter, then normalise

This function is a language model that can see one word back.

<py-cell id="s3-given" title="Step 3 · the next word, given the first" uses="word_counts" needs="s1-normalise">
<script type="text/x-python" data-part="starter">
def next_given(pairs, first):
    kept = [nxt for f, nxt in pairs if ____]        # keep the phrases that fit what we know
    counts = [kept.count(word) for word in WORDS]
    return ____                                     # a distribution

for first in ["the", "a"]:
    print(f"after {first!r:6}", [round(p, 3) for p in next_given(PAIRS, first)])
</script>
<script type="text/x-python" data-part="solution">
def next_given(pairs, first):
    kept = [nxt for f, nxt in pairs if f == first]  # keep the phrases that fit what we know
    counts = [kept.count(word) for word in WORDS]
    return normalise(counts)                        # a distribution

for first in ["the", "a"]:
    print(f"after {first!r:6}", [round(p, 3) for p in next_given(PAIRS, first)])
</script>
<script type="text/x-python" data-part="check">
_the, _a = next_given(PAIRS, "the"), next_given(PAIRS, "a")
assert abs(_the[0] - 0.3) > 1e-9, "You got 0.3 for cat after the. That is 6 of all 20 phrases. Divide by the phrases you kept: normalise(counts)."
assert _the != [6, 2, 4], "These are the counts. Turn them into a distribution with normalise(counts)."
assert abs(_the[0] - 0.4) > 1e-9, "You got 0.4 for cat after the, which is its share of all 20 phrases. The filter is not filtering: keep only pairs where f == first."
assert abs(_the[0] - 0.5) < 1e-9 and abs(sum(_the) - 1) < 1e-9, f"After 'the', expect [0.5, 0.167, 0.333]. You returned {_the}. Keep the pairs with f == first, then return normalise(counts)."
assert [round(_x, 3) for _x in _a] == [0.25, 0.625, 0.125], f"After 'a', expect [0.25, 0.625, 0.125]. You returned {_a}. Compare f with the argument `first`, not with the text 'the'."
</script>
<div data-hint>The first word of each pair is <code>f</code>. What we know is <code>first</code>.</div>
<div data-hint>Step 1 already turns counts into a distribution: <code>normalise(counts)</code>.</div>
</py-cell>

`dog` is the least likely word after `the` (0.167) and the most likely after `a` (0.625). The context changed, so the distribution changed.

### Step 4: one number from a whole list

Suppose you ask a model to rate an answer from 1 to 5. It does not only write "4". It gives every rating a probability. The five below were typed by us.

<py-cell id="s4-expected" title="Step 4 · expected value" uses="word_counts" needs="s2-pick">
<script type="text/x-python" data-part="starter">
import random

def expected(probs, values):
    return sum(____ for p, v in zip(probs, values))

ratings = [1, 2, 3, 4, 5]
probs = [0.05, 0.10, 0.20, 0.40, 0.25]
print("expected rating:", round(expected(probs, ratings), 3))

rng = random.Random(1)
draws = [pick(ratings, probs, rng.random()) for _ in range(1000)]
print("average of 1,000 draws:", sum(draws) / len(draws))
</script>
<script type="text/x-python" data-part="solution">
import random

def expected(probs, values):
    return sum(p * v for p, v in zip(probs, values))

ratings = [1, 2, 3, 4, 5]
probs = [0.05, 0.10, 0.20, 0.40, 0.25]
print("expected rating:", round(expected(probs, ratings), 3))

rng = random.Random(1)
draws = [pick(ratings, probs, rng.random()) for _ in range(1000)]
print("average of 1,000 draws:", sum(draws) / len(draws))
</script>
<script type="text/x-python" data-part="check">
_e = expected([0.05, 0.10, 0.20, 0.40, 0.25], [1, 2, 3, 4, 5])
assert abs(_e - 15) > 1e-9, "You added up the ratings and got 15. Weigh each one by its probability: p * v."
assert abs(_e - 1) > 1e-9, "You added up the probabilities and got 1. Multiply each by its value: p * v."
assert abs(_e - 3.7) < 1e-9, f"0.05×1 + 0.10×2 + 0.20×3 + 0.40×4 + 0.25×5 = 3.7. You returned {_e}. Each term is p * v."
assert abs(expected([0.5, 0.5], [0, 10]) - 5) < 1e-9, "A fair coin worth 0 or 10 has an expected value of 5."
</script>
<div data-hint>Each value counts for as much as it is likely: <code>p * v</code>.</div>
</py-cell>

The expected rating is 3.7, and a thousand draws average 3.737. No single rating is ever 3.7. In writing: `E[rating] = Σ p × v`. The `Σ` (a Greek capital S, for "sum") is your `sum(...)`, and `E` stands for "expected".

## Break it

<break-it id="b1">

**Experiment 1: cut a word and forget to normalise.** Your product must never say `door`. A teammate removes it from the list and leaves the other two probabilities as they were, `0.5` and `0.167`. They run the same `pick`.

<predict-q id="b1-p" kind="number" answer="4000" tolerance="400">

Out of 12,000 draws, about how many return no word at all?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a list that adds up to 0.667" uses="word_counts">
<script type="text/x-python" data-part="starter">
import random

words, cut = ["cat", "dog"], [6 / 12, 2 / 12]        # door is gone, nothing was rescaled
print("adds up to", round(sum(cut), 3))

rng = random.Random(1)
rs = [rng.random() for _ in range(12000)]

draws = [pick(words, cut, r) for r in rs]
print("no word:", draws.count(None), " cat:", draws.count("cat"), " dog:", draws.count("dog"))

patched = [pick(words, cut, r) or words[-1] for r in rs]      # "just return the last word"
print("patched:    dog's share", round(patched.count("dog") / 12000, 3))

fixed = [pick(words, normalise(cut), r) for r in rs]
print("normalised: dog's share", round(fixed.count("dog") / 12000, 3))
</script>
</py-cell>

<div slot="why">

**About 4,000**: 3,979 with this seed. The line now ends at 0.667, and a third of the random numbers land past the end.

The patch is worse than returning nothing. "If nothing was picked, return the last word" hands all of the missing third to `dog`. Its share should be 0.25 and becomes 0.5. Nothing fails, and `dog` appears twice as often as it should. Normalising again gives `cat` 0.75 and `dog` 0.25, the same 3 to 1 as before the cut.

Real samplers cut words all the time: top-k, top-p and banned tokens all do it. Each cut must be followed by a normalise. [Sampling](#/l/0-start/sampling) builds those cuts.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: condition the wrong way round.** A teammate builds the next-word list for `the` by asking of each word: "when this word appears, how often was `the` before it?" That is `P(the | cat)`, `P(the | dog)`, `P(the | door)`. Then they normalise, so the list adds up to 1 and looks healthy.

<predict-q id="b2-p" kind="choice">

Which word does their model think is most likely after `the`?

- `cat`, as before
- `dog`
- <span data-correct>`door`</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the bar, swapped" uses="word_counts">
<script type="text/x-python" data-part="starter">
right = next_given(PAIRS, "the")
swapped = [first_given(PAIRS, word)[0] for word in WORDS]       # P(the | word), one per word

print("right:               ", [round(p, 3) for p in right], " adds up to", round(sum(right), 3))
print("swapped:             ", [round(p, 3) for p in swapped], " adds up to", round(sum(swapped), 3))
print("swapped, normalised: ", [round(p, 3) for p in normalise(swapped)])
</script>
</py-cell>

<div slot="why">

**`door`.** Of the 5 phrases with `door`, 4 start with `the`, so `P(the | door)` is 0.8, more than `cat`'s 0.75. But `door` is rarer, and the swapped question never looks at that. After normalising, `door` leads with 0.436 against 0.409.

The clue was there before the last step: the three numbers add up to 1.836. They are not one distribution. They are three numbers from three different ones. A list of probabilities that does not add up to 1 is telling you about a bug, and normalising it silences the message. Assert the sum first.

</div>
</break-it>

## In real models

- **Every step of generation is `P(next token | all tokens so far)`.** Your table had 3 words and looked one word back. A real model has tens of thousands of tokens and reads thousands back. It cannot store such a table, so it computes the row when asked. [What an LLM is](#/l/0-start/what-an-llm-is) shows why the table cannot grow.
- **The draw is your `pick`.** The open GPT code nanoGPT ends each step with `probs = F.softmax(logits, dim=-1)` and `idx_next = torch.multinomial(probs, num_samples=1)`: make a distribution, draw one. Softmax, which turns raw scores into probabilities, gets built in [the next maths lesson](#/l/1-neural-networks/logarithms-and-exponents).
- **The expected rating is a published method.** G-Eval, a 2023 paper on using a model as a judge, multiplies each score by its token probability and adds them up. The authors say this gives "more fine-grained, continuous scores".
- **Training minimises an average.** The loss of a language model is averaged over many tokens. It estimates the expected loss on text of that kind, the way 1,000 draws estimated 3.7.

Below is a real model. It is TinyStories 3M, about 23 MB on a first visit, trained on children's stories. For this prompt ` girl` gets about 67%. Change `little` to `big` and run it again: you have changed what stands after the bar, so you get another distribution. We have not recorded what it gives for `big`.

<model-play id="mp" prompt="Once upon a time, there was a little"></model-play>

**What to do with this as an engineer**

1. Whenever code makes or changes a probability list, assert that it adds up to 1, within a small tolerance.
2. Say every percentage with its "of what". "90% caught" and "90% of alarms were right" are different numbers, as Go deeper shows.
3. When a report shows a probability, ask what was known when it was computed.

## Go deeper

### The notation, as code

| Written | Read as | In this lesson's code |
|---|---|---|
| `P(cat)` | the probability of cat | `probs["cat"]` |
| `P(the, cat)` | the probability of both, in one phrase | `PAIRS.count(("the", "cat")) / len(PAIRS)`, 0.3 |
| `P(cat \| the)` | the probability of cat, given the | `next_given(PAIRS, "the")[0]`, 0.5 |
| `Σ p = 1` | they add up to 1 | `sum(probs) == 1`, within rounding |
| `x ~ P` | x is drawn from P | `x = pick(words, probs, rng.random())` |
| `E[v]` | the expected value of v | `expected(probs, values)` |

### The product rule, and how it makes a text

`P(the, cat)` is a [[joint probability|joint-probability]]: both things at once. It can be reached in two steps. 12 of 20 phrases start with `the`. Of those, 6 of 12 go on with `cat`.

`P(the, cat) = P(the) × P(cat | the) = 12/20 × 6/12 = 6/20 = 0.3`

The 12 cancels. That is the whole proof. Repeat it and you get the probability of a longer text: the product of each token's probability given everything before it. The Deep Learning book calls this the chain rule, or product rule, of probability. [Run a tiny model](#/l/0-start/run-a-tiny-model) multiplies out a story this way. Such products get very small, which is where [logarithms](#/l/1-neural-networks/logarithms-and-exponents) come in.

A common mistake is `P(the) × P(cat)` = 0.6 × 0.4 = 0.24. That is right only when the first word tells you nothing about the second. Then the two are called [[independent|independence]]. Here they are not: the true value is 0.3. A model that treated words as independent would write a bag of words.

### Exercise: from the parts to the whole

You are given how likely each first word is, and one row per first word. Build the joint table with the product rule. Then answer "how likely is `cat`, whatever came first?" by adding every joint entry that ends in `cat`. Adding out what you do not care about is called to *marginalise*: it makes the totals in the margin of the table.

<py-cell id="d1-joint" title="Exercise · joint and marginal" uses="word_counts">
<script type="text/x-python" data-part="starter">
P_FIRST = {"the": 0.6, "a": 0.4}
P_NEXT = {first: dict(zip(WORDS, next_given(PAIRS, first))) for first in P_FIRST}

def joint(p_first, p_next):
    return {(f, w): ____ for f in p_first for w in p_next[f]}

def marginal(table, word):
    return sum(____)                   # every entry whose second word is `word`

table = joint(P_FIRST, P_NEXT)
for pair, p in table.items():
    print(pair, round(p, 3))
print("P(cat) =", round(marginal(table, "cat"), 3))
</script>
<script type="text/x-python" data-part="solution">
P_FIRST = {"the": 0.6, "a": 0.4}
P_NEXT = {first: dict(zip(WORDS, next_given(PAIRS, first))) for first in P_FIRST}

def joint(p_first, p_next):
    return {(f, w): p_first[f] * p_next[f][w] for f in p_first for w in p_next[f]}

def marginal(table, word):
    return sum(p for (f, w), p in table.items() if w == word)     # every entry whose second word is `word`

table = joint(P_FIRST, P_NEXT)
for pair, p in table.items():
    print(pair, round(p, 3))
print("P(cat) =", round(marginal(table, "cat"), 3))
</script>
<script type="text/x-python" data-part="check">
_t = joint(P_FIRST, P_NEXT)
assert abs(_t[("the", "cat")] - 0.5) > 1e-9, "You returned P(cat | the), 0.5. The joint also needs how likely `the` is: p_first[f] * p_next[f][w]."
assert abs(_t[("the", "cat")] - 0.3) < 1e-9, f"P(the, cat) should be 0.6 × 0.5 = 0.3. You returned {_t[('the', 'cat')]}. Multiply p_first[f] by p_next[f][w]."
assert abs(sum(_t.values()) - 1) < 1e-9, "All six joint entries together must add up to 1."
_m = marginal(_t, "cat")
assert abs(_m - 1) > 1e-9, "You added up the whole table and got 1. Keep only the entries whose second word is `word`."
assert abs(_m - 0.4) < 1e-9, f"P(cat) should be 0.3 + 0.1 = 0.4, the same as 8 of 20. You returned {_m}."
assert abs(marginal(_t, "dog") - 0.35) < 1e-9, "P(dog) should be 7 of 20 = 0.35. Compare with the argument `word`, not with 'cat'."
</script>
<div data-hint>One joint entry: <code>p_first[f] * p_next[f][w]</code>.</div>
<div data-hint>Loop over <code>table.items()</code>. Each key is a pair: <code>p for (f, w), p in table.items() if w == word</code>.</div>
</py-cell>

You will marginalise in production without calling it that. A yes/no classifier may answer `Yes`, `yes` or ` yes`, which are different tokens. The probability of "yes" is the sum over all of them.

### Bayes' rule: turning the bar around

The product rule works from either side: `P(the) × P(cat | the)` and `P(cat) × P(the | cat)` are both `P(the, cat)`. Set them equal and divide by `P(cat)`:

`P(the | cat) = P(cat | the) × P(the) / P(cat) = 0.5 × 0.6 / 0.4 = 0.75`

This is [[Bayes' rule|bayes-rule]]. It matters whenever you know how a check behaves on each kind of input and want to know what its alarm means.

Suppose 1% of messages to your assistant are attacks. Your filter catches 90% of attacks, and it also flags 5% of harmless messages. These rates are made up for the exercise. A message is flagged. How likely is it to be an attack?

<py-cell id="d2-flags" title="Exercise · what an alarm means" uses="word_counts">
<script type="text/x-python" data-part="starter">
def attack_given_flag(base, caught, false_alarm, n=10_000):
    attacks = n * base
    harmless = n - attacks
    flagged_attacks = attacks * caught
    flagged_harmless = ____
    return ____                        # of everything flagged, the share that is an attack

print("P(flag | attack) = 0.9")
print("P(attack | flag) =", round(attack_given_flag(0.01, 0.90, 0.05), 3))
print("with attacks at 20%:", round(attack_given_flag(0.20, 0.90, 0.05), 3))
</script>
<script type="text/x-python" data-part="solution">
def attack_given_flag(base, caught, false_alarm, n=10_000):
    attacks = n * base
    harmless = n - attacks
    flagged_attacks = attacks * caught
    flagged_harmless = harmless * false_alarm
    return flagged_attacks / (flagged_attacks + flagged_harmless)      # of everything flagged, the share that is an attack

print("P(flag | attack) = 0.9")
print("P(attack | flag) =", round(attack_given_flag(0.01, 0.90, 0.05), 3))
print("with attacks at 20%:", round(attack_given_flag(0.20, 0.90, 0.05), 3))
</script>
<script type="text/x-python" data-part="check">
_g = attack_given_flag(0.01, 0.90, 0.05)
assert abs(_g - 0.009) > 1e-9, "You divided the flagged attacks by all 10,000 messages. We know the message was flagged, so divide by the flagged messages only."
assert abs(_g - 0.9) > 1e-9, "0.9 is P(flag | attack), the other direction. Divide the flagged attacks by everything that was flagged."
assert abs(_g - 90 / 585) < 1e-9, f"Of 10,000 messages, 90 attacks and 495 harmless ones are flagged. 90 / 585 is about 0.154. You returned {_g}. Harmless messages are flagged at the rate false_alarm."
assert abs(attack_given_flag(0.5, 0.9, 0.0) - 1) < 1e-9, "With no false alarms, every flag is an attack: the answer should be 1."
</script>
<div data-hint>There are 9,900 harmless messages and 5% of them are flagged: <code>harmless * false_alarm</code>.</div>
<div data-hint>"Given a flag" is a filter. What is left is <code>flagged_attacks + flagged_harmless</code>.</div>
</py-cell>

About 0.154. Of 10,000 messages, 90 attacks and 495 harmless ones are flagged, so five alarms in six are false. The filter did not get worse. Attacks are rare, and 5% of a large group outnumbers 90% of a small one. With attacks at 20% of traffic the same filter gives 0.818. The share of attacks before you look is called the [[base rate|base-rate]]. Ask for it before you accept any accuracy figure.

### What a condition does not tell you

"Given" means "among the cases where", not "because of". The Deep Learning book's example: the probability that someone is from Germany given that they speak German is high, but teaching a person German does not change where they are from. The same trap in your logs: users who open the help page cancel more often. That is a conditional probability. It does not say that removing the help page would keep them.

A second limit: a condition that never happens has no distribution. The book says it in one line: the conditional probability is only defined when the condition has a probability above 0. In code that is `0 / 0`, and `normalise([0, 0, 0])` has nothing to divide by. A count table meets this on every context it has not seen. A neural model always returns a list, also for nonsense, so you get no error to warn you.

### Whose probability is it?

Your 0.5 was a share of twenty phrases. A model's 0.9 is something else: the output of a function that was tuned until its numbers fitted a lot of text. It is a statement about what text comes next. It is not a promise that nine in ten such answers are true. Whether stated confidence matches the share that turns out right is called [[calibration]], and it has to be measured on your own data. [Showing uncertainty](#/l/8-building/ux-showing-uncertainty) counts how often a confidence signal misleads.

### When outcomes are not a list

Tokens can be listed. A temperature or a delay cannot: between any two values there is another. Then probability is spread over a line as a *density*, and only a stretch of the line has a probability: its area. A density can be above 1, for example 2 over a stretch of 0.5, because 2 × 0.5 = 1. If a library reports a "probability" of 3.7, it is a density. Next-token work does not need them.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The sampler sometimes returns nothing | The list adds up to less than 1 after a cut | Assert the sum after every step that edits the list |
| The last word comes up too often | A fallback hides the same bug | Draw 10,000 times and compare shares with probabilities |
| One draw in many millions returns nothing | Rounding. Adding `0.1` ten times in a loop gives 0.9999999999999999 | Return the last word that has a probability above 0, and only when the sum is within a tolerance of 1 |
| Banned words appear | `r <= running` with `r` equal to 0, or a cut that was applied to a copy | Test with `r = 0` and a first word of probability 0 |
| Probabilities per class add up to more than 1 | They come from different conditions, as in experiment 2 | Write each one as `P(a \| b)` and check that `b` is the same |
| A rare class is predicted far too often | The base rate was left out | Compare the share of predictions with the share in the data |

`random.choices` in Python hides the first bug: it takes relative weights, and scales any list for you. That is handy when you mean it. When the sum was a sign of a mistake, you will not see it.

### In production

- **Log the condition with the probability**: prompt version, model, the list it was chosen from. A bare 0.83 cannot be interpreted a week later.
- **Test samplers with fixed `r` values** at the edges of each stretch, not with random draws. The test is then exact and never flaky. Keep one test of shares over many draws.
- **An expected cost is a plan for many requests, not a limit for one.** If 1% of requests cost 100 times the usual, the average nearly doubles, and the one user who hits it still waits.

### Harder exercises

1. Extend `next_given` to look two words back. Type 30 phrases of three words. How many of the possible two-word contexts did you never see?
2. Write `expected` for the number of tries until a success, when each try succeeds with probability `p`. Simulate it for `p` = 0.25 and compare with 1 ÷ p.
3. In `attack_given_flag`, how low must `false_alarm` go before half of all flags are attacks, at a base rate of 1%? Work it out on paper, then check it with the function. (0.909%, because then 90 harmless messages are flagged.)

### Interview questions

**A classifier has 95% accuracy. Is a positive result 95% likely to be right?**
Not from that number alone. You need the base rate and the false alarm rate. At a 1% base rate, with 90% caught and 5% false alarms, a flag is right about 15% of the time.

**What is the difference between P(A, B) and P(A | B)?**
The first is a share of everything, the second a share of the cases where B holds. Divide the first by P(B) to get the second.

**You mask forbidden tokens before sampling. What else must you do?**
Normalise again, so that the remaining probabilities add up to 1. Otherwise some draws fall off the end, and a fallback gives their share to one token. Masking the scores before softmax does both at once.

**In probability terms, what does a language model compute?**
A conditional distribution: the probability of each token in its vocabulary given the tokens so far. The product of those numbers along a text is the probability of the text.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="No number below 0, and they add up to 1">

Which two things must be true of a list of numbers before you may call it a probability distribution?

<div slot="answer">

No number is below 0, and together they add up to 1. Counts become one when you divide each by the total.

</div>
</recall-q>
<recall-q id="r2" answer="0.5 and 0.75">

Of 20 phrases, 12 start with `the`, 8 end in `cat`, and 6 are `the cat`. Give `P(cat | the)` and `P(the | cat)`, and say how you got them.

<div slot="answer">

6 ÷ 12 = 0.5 and 6 ÷ 8 = 0.75. Keep the cases that fit what stands after the bar, then divide by how many you kept.

</div>
</recall-q>
<recall-q id="r3">

You remove a token from a distribution before sampling. What goes wrong if you change nothing else, and what is the fix?

<div slot="answer">

The list adds up to less than 1, so some random numbers land past the end and pick nothing, or all go to a fallback token. Normalise the list again after the cut.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="goodfellow-dl-probability,seeing-theory-basic,python-random-module,g-eval-paper,karpathy-nanogpt-generate"></res-list>
