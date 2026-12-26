---
id: 1-neural-networks/entropy-and-cross-entropy
title: Entropy and cross-entropy
build: Surprise in bits, then its average, cross-entropy, which is the loss a language model is trained on. Then perplexity, and KL divergence as the part of the loss that training can remove.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["probability-distribution-basics", "next-token-prediction"]
widget: entropy-and-cross-entropy
sources:
  - Shannon, A Mathematical Theory of Communication (section 6) | https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf | 1948-07
  - Goodfellow, Bengio and Courville, Deep Learning, chapter 3 (section 3.13) | https://www.deeplearningbook.org/contents/prob.html | 2016
  - PyTorch 2.16, CrossEntropyLoss | https://docs.pytorch.org/docs/2.16/generated/torch.nn.CrossEntropyLoss.html | opened 2026-12-26
  - Hugging Face Transformers, Perplexity of fixed-length models | https://huggingface.co/docs/transformers/perplexity | opened 2026-12-26
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
---

A language model says how likely every next word is. Then the real next word arrives. How wrong was the model? Training needs that answer as one number, for billions of words, so that it can push the number down. The number is called [[cross-entropy]], and it is an average of something you already have a feeling for: surprise.

### What runs on this page

- **A made-up world of four words**, with probabilities chosen so that you can check every sum by hand.
- **A tiny real model**: it counts which word follows which in 20 words of text.
- **One optional box** near the end runs a small neural network in your browser. We quote no result from that box.

The numbers about GPT-2 are other people's, and each has its source.

## Predict

A model gave the word `hid` a probability of 1/8. Then `hid` came.

<predict-q id="p-coins" kind="number" answer="3">

You flip a fair coin and get heads several times in a row. How many heads in a row are exactly as unlikely as this?

<div slot="reveal">

**3.** One head has probability 1/2. Two in a row: 1/2 × 1/2 = 1/4. Three: 1/8.

That count is the **surprise** of the event, and its unit is the [[bit]]. A probability of 1/8 is worth 3 bits of surprise. A probability of 1/2 is worth 1. Something certain is worth 0.

</div>
</predict-q>

## Play

Four words can follow "the cat". On the left of each row is how often the word really comes. The slider sets how much of its belief the model puts on that word. Three things to try:

1. Start as it is: the model knows nothing and gives every word 25%. Read the average surprise. Then press **Right for "lopsided"**. How much lower does the average go?
2. Can any setting of the sliders get below the floor? Try for a minute.
3. Press **Right for "lopsided"** again, then drag `hid` to 0. What happens to the average?

<surprise-table id="table"></surprise-table>

The player adds up the average from your sliders, one word at a time.

<flow-player flow="average-surprise" input-from="#table" title="Average surprise, word by word"></flow-player>

## The idea

### Surprise is a count of halvings

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="Start at 1 and halve. One half is 1 bit, one quarter is 2 bits, one eighth is 3 bits. Surprise is how many halvings it takes to get from 1 to the probability.">
  <text x="14" y="32" font-size="21">1</text>
  <path class="ink" d="M34 26 L62 26 M54 19 L64 26 L54 33"/>
  <text x="72" y="32" font-size="21">½</text>
  <path class="ink" d="M98 26 L126 26 M118 19 L128 26 L118 33"/>
  <text x="136" y="32" font-size="21">¼</text>
  <path class="ink" d="M162 26 L190 26 M182 19 L192 26 L182 33"/>
  <text x="200" y="32" font-size="21">⅛</text>
  <text x="14" y="66" font-size="16" class="soft">0         1 bit      2 bits     3 bits</text>
  <text x="14" y="116" font-size="21">surprise =</text>
  <text x="14" y="146" font-size="21">how many halvings</text>
  <path class="ink hl" d="M12 154 Q90 161 186 153"/>
  <text x="14" y="188" font-size="16" class="soft">rare word: many halvings.</text>
  <text x="14" y="208" font-size="16" class="soft">sure thing: none.</text>
</svg>
</figure>

How many times must you double 1 to reach 8? Three times. That count is the [logarithm](#/l/1-neural-networks/logarithms-and-exponents) of 8 in base 2. In Python it is `math.log2(8)`, which is 3.

A probability of 1/8 is one chance in 8, so its surprise is `math.log2(1 / p)`. It also works between the round numbers: a probability of 0.9 gives 0.152 bits, and 0.01 gives 6.644. You will often see it written `-log(p)`. That is the same number, because the log of `1 / p` is minus the log of `p`.

Why a log, and not simply "1 minus the probability"? Because surprises should add up.

<predict-q id="p-add" kind="number" answer="4">

A model gives the first word 1/2 and the next word 1/8, and both come. What is the total surprise in bits?

<div slot="reveal">

**4.** That is 1 + 3. The probability of both is 1/2 × 1/8 = 1/16, and 1/16 is 4 halvings. Probabilities multiply along a text, and surprises add. So a whole document has a total surprise, and you can divide it by the number of words.

</div>
</predict-q>

### The average, and its two ingredients

One word is one event. To judge a model, take the average over many. A word that comes half the time counts for half of the average.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="Cross-entropy: add up, over all words, how often the world says it times the surprise at what the model said. The world picks the word. The model sets the surprise.">
  <text x="14" y="34" font-size="20">for every word, add up:</text>
  <text x="14" y="78" font-size="22">how often it comes  ×  surprise at it</text>
  <path class="ink" d="M90 88 L90 108 M83 100 L90 110 L97 100"/>
  <text x="34" y="134" font-size="19">the WORLD</text>
  <path class="ink" d="M300 88 L300 108 M293 100 L300 110 L307 100"/>
  <text x="250" y="134" font-size="19">the MODEL</text>
  <path class="ink hl" d="M32 142 Q90 148 140 141"/>
  <path class="ink hl" d="M248 142 Q300 148 356 141"/>
  <text x="14" y="162" font-size="15" class="soft">same list twice: entropy. two different lists: cross-entropy.</text>
</svg>
</figure>

That is the whole definition of cross-entropy. The world decides which word comes. The model's number decides how surprising it is.

If the model is exactly right, both ingredients are the same list. The average is then as low as it can be, and it has its own name: [[entropy]]. It is the surprise that belongs to the world. Nobody can predict a fair coin, however good their model is.

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `WORDS` (`sat`, `ran`, `ate`, `hid`), `WORLD` (how often each comes: 1/2, 1/4, 1/8, 1/8), and two models. `EVEN` gives every word 1/4. `WRONG` gives 1/8, 1/8, 1/4, 1/2: it is sure of the wrong word.

### Step 1: surprise

<py-cell id="s1-surprise" title="Step 1 · surprise in bits" uses="surprise">
<script type="text/x-python" data-part="starter">
import math

def surprise(p):
    return ____            # how many halvings from 1 down to p

for p in [1, 1/2, 1/8, 0.9, 0.01]:
    print(f"probability {p:<6} surprise {surprise(p):.3f} bits")
</script>
<script type="text/x-python" data-part="solution">
import math

def surprise(p):
    return math.log2(1 / p)            # how many halvings from 1 down to p

for p in [1, 1/2, 1/8, 0.9, 0.01]:
    print(f"probability {p:<6} surprise {surprise(p):.3f} bits")
</script>
<script type="text/x-python" data-part="check">
_s = surprise(1/8)
assert isinstance(_s, (int, float)), f"surprise should return a number. It returned {_s!r}."
assert abs(_s + 3) > 1e-9, "surprise(1/8) is -3. The size is right and the sign is not. The log of a number below 1 is negative, so use math.log2(1 / p), or put a minus in front."
assert abs(_s - 2.0794) > 1e-3, "surprise(1/8) is 2.079. That is the natural log, which counts in another unit. For bits use math.log2."
assert abs(_s - 0.375) > 1e-9, "surprise(1/8) is 0.375. You multiplied by p. That belongs to the average, in the next step. Here you want the surprise of one event alone."
assert abs(_s - 3) < 1e-9, f"1/8 is three halvings of 1, so surprise(1/8) should be 3. Yours is {_s}."
assert surprise(1) == 0, "Something certain is no surprise: surprise(1) should be 0."
assert abs(surprise(1/2 * 1/8) - 4) < 1e-9, "Surprises should add up: surprise(1/2 * 1/8) should be 1 + 3 = 4."
</script>
<div data-hint>One chance in how many? A probability of 1/8 is one chance in 8, and that is <code>1 / p</code>.</div>
<div data-hint><code>math.log2(8)</code> is 3. So the answer is <code>math.log2(1 / p)</code>.</div>
</py-cell>

### Step 2: the average, for a right and a wrong model

`zip` walks through both lists together, so `p` is the world's number for a word and `q` is the model's number for the same word.

<py-cell id="s2-ce" title="Step 2 · cross-entropy and entropy" uses="surprise" needs="s1-surprise">
<script type="text/x-python" data-part="starter">
def cross_entropy(world, model):
    total = 0
    for p, q in zip(world, model):
        if p > 0:                      # a word that never comes adds nothing
            total += ____              # how often it comes, times the surprise at the model's number
    return total

def entropy(world):
    return cross_entropy(____, ____)   # the same average, for a model that is exactly right

show("a perfect model", entropy(WORLD))
show("knows nothing (EVEN)", cross_entropy(WORLD, EVEN))
show("sure and wrong (WRONG)", cross_entropy(WORLD, WRONG))
</script>
<script type="text/x-python" data-part="solution">
def cross_entropy(world, model):
    total = 0
    for p, q in zip(world, model):
        if p > 0:                      # a word that never comes adds nothing
            total += p * surprise(q)   # how often it comes, times the surprise at the model's number
    return total

def entropy(world):
    return cross_entropy(world, world) # the same average, for a model that is exactly right

show("a perfect model", entropy(WORLD))
show("knows nothing (EVEN)", cross_entropy(WORLD, EVEN))
show("sure and wrong (WRONG)", cross_entropy(WORLD, WRONG))
</script>
<script type="text/x-python" data-part="check">
_c = cross_entropy(WORLD, EVEN)
assert abs(_c - 2.25) > 1e-9, "cross_entropy(WORLD, EVEN) is 2.25. The two lists are swapped: you averaged with the model's numbers and measured surprise at the world's. The world picks the word (p), the model sets the surprise (q): p * surprise(q)."
assert abs(_c - 1.75) > 1e-9, "cross_entropy(WORLD, EVEN) is 1.75, which is the answer for a perfect model. You used p twice. The surprise is at the model's number: surprise(q)."
assert abs(_c - 8) > 1e-9, "cross_entropy(WORLD, EVEN) is 8. You added the surprises without weighting them. Multiply each by how often the word comes, p."
assert abs(_c - 2) < 1e-9, f"Every surprise is 2 bits when each word got 1/4, so the average is 2. Yours is {_c}."
assert abs(cross_entropy(WORLD, WRONG) - 2.625) < 1e-9, f"1/2*3 + 1/4*3 + 1/8*2 + 1/8*1 = 2.625. Yours is {cross_entropy(WORLD, WRONG)}."
assert abs(entropy(WORLD) - 1.75) < 1e-9, f"entropy(WORLD) should be 1/2*1 + 1/4*2 + 1/8*3 + 1/8*3 = 1.75. Yours is {entropy(WORLD)}. Pass the world as both lists."
assert entropy([1, 0]) == 0, "A world where one thing always happens has entropy 0. Keep the `if p > 0` line."
</script>
<div data-hint>The world's number is <code>p</code> and the model's is <code>q</code>. The surprise is at what the model said.</div>
<div data-hint><code>p * surprise(q)</code>, and <code>cross_entropy(world, world)</code>.</div>
</py-cell>

The perfect model still pays 1.75 bits a word. Knowing nothing costs 2. Being sure of the wrong word costs 2.625, which is worse than knowing nothing.

### Step 3: the loss of a real model on real text

With real text nobody can give you `WORLD`. You only have the text: one word came, the others did not. That turns out to be enough. The text itself does the averaging, because common words come up often. So look up **the probability the model gave to the word that came**, take its surprise, and average over the text.

Training code uses the natural log, `math.log`, instead of `math.log2`. It counts in another unit, the [[nat]]. One nat is 1.443 bits. Nothing else changes, as with miles and kilometres.

Our real model counts pairs of words in this text: `the cat sat on the mat . the cat ate the fish . the dog sat on the rug .` Then it reads a sentence it never saw: `the dog ate the fish .`

<py-cell id="s3-loss" title="Step 3 · the training loss, and perplexity" uses="surprise">
<script type="text/x-python" data-part="starter">
import math

def average_loss(given):
    # given: for each word that came, the probability the model had given to it
    return sum(____ for p in given) / ____

def perplexity(given):
    return math.exp(average_loss(given))         # exp undoes the log

given = given_to_truth(HELD_OUT)
for word, p in zip(HELD_OUT[1:], given):
    print(f"{word:<5} was given {p:.3f}")
show("average loss, in nats", average_loss(given))
show("perplexity", perplexity(given))
show("loss when knowing nothing", average_loss([1/10] * 5))     # 10 different words exist here
</script>
<script type="text/x-python" data-part="solution">
import math

def average_loss(given):
    # given: for each word that came, the probability the model had given to it
    return sum(-math.log(p) for p in given) / len(given)

def perplexity(given):
    return math.exp(average_loss(given))         # exp undoes the log

given = given_to_truth(HELD_OUT)
for word, p in zip(HELD_OUT[1:], given):
    print(f"{word:<5} was given {p:.3f}")
show("average loss, in nats", average_loss(given))
show("perplexity", perplexity(given))
show("loss when knowing nothing", average_loss([1/10] * 5))     # 10 different words exist here
</script>
<script type="text/x-python" data-part="check">
_l = average_loss(given_to_truth(HELD_OUT))
assert _l > 0, f"The loss is {_l:.3f}. A loss cannot be negative here: the log of a probability is below 0, so put a minus in front, -math.log(p)."
assert abs(_l - 9.9665) > 1e-2, "You returned the total, 9.967. Divide by the number of words, len(given), or a longer text would always look worse."
assert abs(_l - 2.8757) > 1e-3, "You returned 2.876, which is the answer in bits. Training code uses the natural log: math.log."
assert abs(_l - 1.9933) < 1e-3, f"The average loss should be about 1.993 nats. Yours is {_l:.3f}. For each p: -math.log(p). Then divide by len(given)."
assert abs(perplexity([1/4, 1/4]) - 4) < 1e-9, "A model that always gives 1/4 has perplexity 4. Keep perplexity as it was: math.exp of the average loss."
</script>
<div data-hint>The surprise of one word in nats is <code>-math.log(p)</code>.</div>
<div data-hint>The average divides by how many there are: <code>len(given)</code>.</div>
</py-cell>

This is the training loss of a language model: **the average of minus the log of the probability given to the token that came.** Ours is 1.993 nats, against 2.303 for a model that knows nothing about its 10 words.

[[Perplexity]] is the same number, turned back into a count: `exp(1.993)` is 7.339. The model was as unsure as if it had to guess among 7.339 equally likely words. Knowing nothing would be 10.

### Step 4: the part that training can remove

The floor belongs to the world. What is above it belongs to the model, and it is called the [[KL divergence|kl-divergence]], after Kullback and Leibler.

<py-cell id="s4-kl" title="Step 4 · above the floor" uses="surprise" needs="s1-surprise,s2-ce">
<script type="text/x-python" data-part="starter">
def kl(world, model):
    return ____            # the model's average surprise, minus the floor

show("perfect model", kl(WORLD, WORLD))
show("knows nothing", kl(WORLD, EVEN))
show("sure and wrong", kl(WORLD, WRONG))
print()
lopsided, flat = [0.9, 0.1], [0.5, 0.5]
show("kl(lopsided, flat)", kl(lopsided, flat))
show("kl(flat, lopsided)", kl(flat, lopsided))
</script>
<script type="text/x-python" data-part="solution">
def kl(world, model):
    return cross_entropy(world, model) - entropy(world)            # the model's average surprise, minus the floor

show("perfect model", kl(WORLD, WORLD))
show("knows nothing", kl(WORLD, EVEN))
show("sure and wrong", kl(WORLD, WRONG))
print()
lopsided, flat = [0.9, 0.1], [0.5, 0.5]
show("kl(lopsided, flat)", kl(lopsided, flat))
show("kl(flat, lopsided)", kl(flat, lopsided))
</script>
<script type="text/x-python" data-part="check">
_k = kl(WORLD, EVEN)
assert abs(_k + 0.25) > 1e-9, "kl(WORLD, EVEN) is -0.25: the subtraction is the wrong way round. No model beats the floor, so take the floor away from the model's average."
assert abs(_k) > 1e-9, "kl(WORLD, EVEN) is 0, but EVEN is not the world. Did you subtract entropy(model)? The floor is the entropy of the world."
assert abs(_k - 0.25) < 1e-9, f"cross_entropy is 2 and the floor is 1.75, so kl(WORLD, EVEN) should be 0.25. Yours is {_k}."
assert abs(kl(WORLD, WRONG) - 0.875) < 1e-9, f"2.625 - 1.75 = 0.875. Yours is {kl(WORLD, WRONG)}."
assert abs(kl([0.9, 0.1], [0.5, 0.5]) - 0.531) < 1e-3, f"kl([0.9, 0.1], [0.5, 0.5]) should be about 0.531. Yours is {kl([0.9, 0.1], [0.5, 0.5]):.3f}. Keep the order: cross_entropy(world, model) - entropy(world)."
</script>
<div data-hint>Both parts exist already, from step 2: <code>cross_entropy(world, model)</code> and <code>entropy(world)</code>.</div>
<div data-hint><code>cross_entropy(world, model) - entropy(world)</code></div>
</py-cell>

The KL divergence is 0 for a perfect model, 0.25 bits for `EVEN` and 0.875 for `WRONG`. It is never negative. The last two lines, 0.531 and 0.737, show that swapping the lists changes the answer. So it is a cost and not a distance: it matters which list is the world.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="A bar of loss in two parts. The left part is the entropy, which belongs to the world and stays. The right part is KL, which belongs to the model, and training removes it.">
  <path class="ink" d="M16 40 L270 40 L270 76 L16 76 Z"/>
  <path class="ink hl" d="M272 40 L400 40 L400 76 L272 76 Z"/>
  <text x="80" y="65" font-size="20">entropy</text>
  <text x="318" y="65" font-size="20">KL</text>
  <text x="40" y="104" font-size="17" class="soft">the world's. it stays.</text>
  <text x="262" y="104" font-size="15" class="soft">the model's. train it away.</text>
  <text x="16" y="26" font-size="17">loss = cross-entropy</text>
  <text x="16" y="138" font-size="16" class="soft">so a perfect model does not have loss 0.</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: one zero.** Our count model adds 1 to every count, so that no word gets a probability of 0. Take that away. In the training text `dog` is never followed by `ate`, so the plain counts give `ate` a 0. The other four words of the sentence are fine.

<predict-q id="b1-p" kind="choice">

What is the average loss over the five words now?

- A little higher, because it is only one word in five
- About five times higher
- <span data-correct>It has no finite value</span>
- Lower, because the other four words get better probabilities

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · how much to add to each count" uses="surprise" needs="s3-loss">
<script type="text/x-python" data-part="starter">
print("plain counts:", [round(p, 2) for p in given_to_truth(HELD_OUT, extra=0)])

for extra in [0, 0.001, 0.1, 1, 10]:
    try:
        new = f"{average_loss(given_to_truth(HELD_OUT, extra)):.3f}"
    except ValueError as error:                 # Python refuses to take the log of 0
        new = f"no answer ({error})"
    print(f"add {extra:<6} training text {average_loss(given_to_truth(TRAIN, extra)):.3f}   new sentence {new}")
</script>
</py-cell>

<div slot="why">

**No finite value.** You can halve 1 as often as you like and never reach 0, so the surprise at a probability of 0 has no limit. One infinite word makes the whole average infinite, however good the other four are. Python raises a `ValueError`. NumPy and PyTorch return `inf` or `nan` instead, and it spreads.

Read the two columns. On the training text, adding nothing has the lowest loss (0.566), and the more you add, the higher it gets. On the new sentence, adding nothing fails and 0.001 is poor (2.104). Adding 0.1 does best there (1.579). Adding 1, as in step 3, gives 1.993. Adding 10 drowns the counts, and the loss (2.256) is close to knowing nothing (2.303). Low loss on text the model has seen is not the goal.

A neural network ends in softmax, which in exact arithmetic never gives 0. In a computer it can round to 0, which is why the loss should be computed from the scores. Go deeper builds that.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: right equally often.** Two models each predict 10 words, and each has the right word on top 9 times. The bold one gives the right word 0.99 when it is right, and 0.0001 the one time it is wrong. The careful one gives 0.60 when right and 0.40 when wrong.

<predict-q id="b2-p" kind="choice">

Which model has the lower loss?

- The bold one: it is far surer on nine words out of ten
- <span data-correct>The careful one</span>
- They tie, since both are right 9 times in 10

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · bold against careful" uses="surprise" needs="s3-loss">
<script type="text/x-python" data-part="starter">
import math
bold    = [0.99] * 9 + [0.0001]
careful = [0.60] * 9 + [0.40]
for name, given in [("bold", bold), ("careful", careful)]:
    print(f"{name:<8} loss {average_loss(given):.3f}   one right word costs {-math.log(given[0]):.3f}   the wrong one {-math.log(given[-1]):.3f}")
</script>
</py-cell>

<div slot="why">

**The careful one: 0.551 against 0.930.** The bold model pays almost nothing nine times and 9.210 once. That one word is 99% of its loss.

Accuracy only counts who was on top, so it calls this a tie. Cross-entropy asks how much belief sat on the truth. Moving from 0.60 to 0.99 saves about 0.5 nats. Moving from 0.40 to 0.0001 costs about 8.3. That is why training with this loss teaches a model not to say "never" about things that happen.

</div>
</break-it>

## In real models

**The loss line of a language model is your step 3.** The training code of Karpathy's nanoGPT computes it in one line: `F.cross_entropy(logits.view(-1, …), targets.view(-1), ignore_index=-1)`. The [[logits]] are the raw scores for every token, before softmax. The targets are the ids of the tokens that really came. `view(-1)` puts the positions of all texts in one long list, and the function averages over it.

That gives you a number to expect. nanoGPT's file gives GPT-2's vocabulary as 50,257 tokens. A model that knows nothing gives each 1/50,257, and its loss is `math.log(50257)` = 10.825 nats. A new model whose loss starts far above that is not merely ignorant. It is sure of wrong things, and something in its setup is wrong.

<right-now checked="2026-12-26">

**Today's tools and one measured example.** <claim-tag kind="documented"></claim-tag>

- PyTorch 2.16, `CrossEntropyLoss`: the input "is expected to contain the unnormalized logits for each class". The default is the mean over positions, and the docs call it "equivalent to applying LogSoftmax on an input, followed by NLLLoss". So it does the softmax and the log for you.
- Hugging Face's docs define perplexity as "the exponentiated average negative log-likelihood of a sequence": your `exp(average_loss)`.
- The same page measures GPT-2 Large on the WikiText-2 test text and gets **19.44** or **16.44**. Same model, same text. The second run lets each token see more of the text before it. As losses these are 2.967 and 2.800 nats (our arithmetic).

Sources: [PyTorch](https://docs.pytorch.org/docs/2.16/generated/torch.nn.CrossEntropyLoss.html) · [Hugging Face](https://huggingface.co/docs/transformers/perplexity) · [nanoGPT model.py](https://github.com/karpathy/nanoGPT/blob/master/model.py)

</right-now>

**Look at real surprise.** This box runs a small network trained on children's stories, about 23 MB on the first load. Compare an obvious ending with an open one, such as `Tom was scared of the`. The lesson on [sampling](#/l/0-start/sampling) gives the entropy of its predictions for these two prompts: 0.22 bits and 8.3 bits. Pick any bar, and put its probability into your `surprise` function.

<model-play id="mp-real" prompt="They all lived happily ever"></model-play>

**What to do with this as an engineer**

1. When someone reports a loss, ask three things: on which text, in which unit, and per what (token, word or character)?
2. Know the loss of a model that knows nothing: the log of the number of choices. Compare with it first.
3. Do not wait for a loss of 0. If training loss gets near 0 on varied text, suspect that the model has memorised it.
4. Watch the loss on text the model has not seen. The lesson on [overfitting](#/l/1-neural-networks/overfitting-and-splits) builds on that.

The next lesson asks how training pushes this number down: [derivatives by nudging](#/l/1-neural-networks/derivatives-by-nudging). What this loss punishes compared with others is in [loss functions](#/l/1-neural-networks/loss-functions), and [perplexity](#/l/2-language-models/perplexity) has its own lesson.

## Go deeper

### Reading the formulas

You can now read the line that papers write. The big Σ is a `for` loop that adds.

$$H(p, q) = -\sum_i p_i \log q_i$$

| Symbol | Plain meaning | In your code |
|---|---|---|
| $i$ | which word | the position in the lists |
| $p_i$ | how often word $i$ really comes | `p` from `world` |
| $q_i$ | what the model gave word $i$ | `q` from `model` |
| $H(p, q)$ | cross-entropy | `cross_entropy(world, model)` |
| $H(p)$ | entropy | `entropy(world)` |
| $D_{KL}(p \Vert q)$ | KL divergence, $H(p,q) - H(p)$ | `kl(world, model)` |

Step 3 is the same formula. At one position of a text the world is a list with 1 for the word that came and 0 for the rest. Every term with a 0 disappears, and `-log(q)` for that one word is left. The usual name for that kind of list is [[one-hot]].

Shannon defined entropy in 1948, in section 6 of the paper that founded information theory. He asked for a measure of "how uncertain we are of the outcome" with three reasonable properties, and showed that only this formula has them, up to a choice of unit. One property is that a choice made in two stages must give the same total. That is the adding up from Predict. He credits the word "bits" to J. W. Tukey.

### Why no model beats the floor

Four small steps, with the natural log.

1. For any positive number $x$, $\log x \le x - 1$. Try it: for $x = 2$, 0.693 against 1. For $x = 0.5$, −0.693 against −0.5. They are equal only at $x = 1$.
2. KL is the sum of $p_i \log(p_i / q_i)$, which is minus the sum of $p_i \log(q_i / p_i)$. It runs over the words that can come, those with $p_i > 0$.
3. Use step 1 with $x = q_i / p_i$. Each $p_i \log(q_i / p_i)$ is at most $p_i (q_i / p_i - 1) = q_i - p_i$.
4. Add over those words. The $q_i$ add up to at most 1 and the $p_i$ add up to 1, so the sum is at most 0. KL is minus that sum, so it is at least 0.

It is 0 only when every $q_i / p_i$ is 1: the model equals the world. The entropy does not depend on the model at all. So lowering cross-entropy and lowering KL are the same job. The Deep Learning book says it so: minimising the cross-entropy "with respect to Q is equivalent to minimizing the KL divergence, because Q does not participate in the omitted term."

### The loss straight from the scores

A network gives scores, not probabilities. The obvious code is softmax, then log. Give it the scores 2000 and 0, with the second one right. Softmax rounds the second probability to 0, and the log of 0 fails, although the true loss is simply 2000.

The way out is algebra. The probability of the target is $e^{s_t} / \text{total}$, where $s_t$ is the target's score and the total is the sum of $e^{s}$ over all scores. The log of a division is a subtraction, so

`loss = log(total) - score of the target`

The total can overflow, so take the biggest score `top` out first: `log(total) = top + log(sum of exp(s - top))`. The lesson on [logarithms](#/l/1-neural-networks/logarithms-and-exponents) covers that trick for softmax itself.

<py-cell id="d1-scores" title="Exercise · loss from scores" uses="surprise">
<script type="text/x-python" data-part="starter">
import math

def loss_from_scores(scores, target):
    top = max(scores)
    log_total = ____ + math.log(sum(math.exp(____) for s in scores))
    return ____

print(loss_from_scores([2.0, 1.0, 0.0], 0))      # softmax gives this one 0.665
print(loss_from_scores([2.0, 1.0, 0.0], 2))      # and this one 0.090
print(loss_from_scores([2000.0, 0.0], 1))        # softmax, then log, fails here
</script>
<script type="text/x-python" data-part="solution">
import math

def loss_from_scores(scores, target):
    top = max(scores)
    log_total = top + math.log(sum(math.exp(s - top) for s in scores))
    return log_total - scores[target]

print(loss_from_scores([2.0, 1.0, 0.0], 0))      # softmax gives this one 0.665
print(loss_from_scores([2.0, 1.0, 0.0], 2))      # and this one 0.090
print(loss_from_scores([2000.0, 0.0], 1))        # softmax, then log, fails here
</script>
<script type="text/x-python" data-part="check">
def _try(scores, target):
    try:
        return loss_from_scores(scores, target)
    except OverflowError:
        raise AssertionError(f"loss_from_scores({scores}, {target}) overflows. Subtract the biggest score inside exp: math.exp(s - top).")
    except ValueError:
        raise AssertionError(f"loss_from_scores({scores}, {target}) took the log of 0. Every exp rounded to 0, so the shift goes the wrong way. It is s - top.")
_a = _try([2.0, 1.0, 0.0], 0)
assert abs(_a + 0.4076) > 1e-3, "The loss is negative. It is the log of the total minus the target's score, not the other way round."
assert abs(_a - 0.4076) < 1e-3, f"For scores [2, 1, 0] and target 0 the loss is -log(0.665) = 0.408. Yours is {_a:.3f}. Did you add `top` back in front of the log?"
assert abs(_try([2.0, 1.0, 0.0], 2) - 2.4076) < 1e-3, f"For target 2 the loss is -log(0.090) = 2.408. Yours is {_try([2.0, 1.0, 0.0], 2):.3f}. Subtract scores[target], not the biggest score."
assert abs(_try([2000.0, 0.0], 1) - 2000) < 1e-6, f"For scores [2000, 0] and target 1 the loss is 2000. Yours is {_try([2000.0, 0.0], 1)}."
</script>
<div data-hint>What you subtract inside <code>exp</code> you must add back outside the log: <code>top + math.log(...)</code>, with <code>s - top</code> inside. <code>OverflowError</code> means the shift is missing or goes the wrong way.</div>
<div data-hint>The last line is <code>log_total - scores[target]</code>.</div>
</py-cell>

The three losses are about 0.408, 2.408 and exactly 2000. This is why PyTorch asks for logits. If you pass it probabilities, it runs softmax a second time and gives a wrong loss without an error.

### What the extra bits are: file size

Bits of surprise are also bits in a file. Write each word as a code of 0s and 1s, and give frequent words short codes. `RIGHT_CODE` suits the world: a word with probability 1/2 gets 1 bit, 1/4 gets 2, 1/8 gets 3. `WRONG_CODE` was made for the model that is sure of `hid`. No code is the start of another, so the reader of the file always knows where a word ends.

<py-cell id="d2-codes" title="Exercise · measure the file" uses="surprise">
<script type="text/x-python" data-part="starter">
RIGHT_CODE = {"sat": "0", "ran": "10", "ate": "110", "hid": "111"}
WRONG_CODE = {"hid": "0", "ate": "10", "sat": "110", "ran": "111"}

def encode(words, code):
    return ____                          # one string of 0s and 1s for all the words

def bits_per_word(words, code):
    return ____

day = "sat ran sat ate sat ran hid sat".split()      # 8 words, in the world's proportions
print(encode(day, RIGHT_CODE), bits_per_word(day, RIGHT_CODE))
print(encode(day, WRONG_CODE), bits_per_word(day, WRONG_CODE))
</script>
<script type="text/x-python" data-part="solution">
RIGHT_CODE = {"sat": "0", "ran": "10", "ate": "110", "hid": "111"}
WRONG_CODE = {"hid": "0", "ate": "10", "sat": "110", "ran": "111"}

def encode(words, code):
    return "".join(code[w] for w in words)           # one string of 0s and 1s for all the words

def bits_per_word(words, code):
    return len(encode(words, code)) / len(words)

day = "sat ran sat ate sat ran hid sat".split()      # 8 words, in the world's proportions
print(encode(day, RIGHT_CODE), bits_per_word(day, RIGHT_CODE))
print(encode(day, WRONG_CODE), bits_per_word(day, WRONG_CODE))
</script>
<script type="text/x-python" data-part="check">
_day = "sat ran sat ate sat ran hid sat".split()
_e = encode(_day, RIGHT_CODE)
assert isinstance(_e, str), f"encode should return one string. It returned a {type(_e).__name__}. Join the codes: ''.join(...)."
assert " " not in _e, "There are spaces in the file. A file of bits has only 0s and 1s, and this code does not need separators."
assert _e == "01001100101110", f"The first word sat is 0, then ran is 10, and so on: 01001100101110. Yours is {_e!r}."
_b = bits_per_word(_day, RIGHT_CODE)
assert _b != 14, "You returned the total, 14 bits. Divide by the number of words."
assert abs(_b - 1.75) < 1e-9, f"14 bits for 8 words is 1.75. Yours is {_b}. Divide by len(words), not by the number of different words."
assert abs(bits_per_word(_day, WRONG_CODE) - 2.625) < 1e-9, f"With WRONG_CODE it is 21 bits for 8 words, 2.625. Yours is {bits_per_word(_day, WRONG_CODE)}."
</script>
<div data-hint>Look up each word in <code>code</code>, and join the pieces with <code>"".join(...)</code>.</div>
<div data-hint><code>len(encode(words, code)) / len(words)</code></div>
</py-cell>

You get 1.75 and 2.625: the entropy, and the cross-entropy of `WRONG`. The difference, 0.875 bits a word, is the KL divergence, now visible as wasted space. A better model of a text is a better compressor of it.

The match is exact here because every probability is a half, a quarter or an eighth. A code for a probability of 0.9 would need 0.152 bits, and a single word cannot use less than one. Real compressors get around that by coding many words together.

### KL has a direction

`kl(p, q)` averages over what `p` does. It is large when `p` does something that `q` calls nearly impossible, and it ignores places where `p` never goes. With `[0.9, 0.1]` and `[0.5, 0.5]` you got 0.531 one way and 0.737 the other.

When you fit a model to data, the data is `p`. The model is punished for calling real text impossible. It is punished less directly for giving belief to nonsense: only because that belief is missing elsewhere. Always write down which list is averaged over. Libraries also differ in argument order, so test with these two small lists before you trust a call.

### What perplexity cannot compare

Take one text that costs a model 240 bits in total. One [[tokenizer]] cuts it into 60 tokens: 4 bits each, perplexity 2⁴ = 16. Another cuts it into 120 tokens: 2 bits each, perplexity 2² = 4. The total is the same and one perplexity is four times the other. (This is our made-up example.) Hugging Face's page warns that tokenization "has a direct impact on a model's perplexity".

| You want to compare | Is it fair? | Use instead |
|---|---|---|
| Two checkpoints of one model, same text | Yes | Loss per token |
| Two models with different tokenizers | Not per token | Total bits divided by characters or bytes |
| Two texts, one model | Only as "which text is harder" | The gap to a baseline on each text |
| Two chat assistants | No. Loss says how well text is predicted, not whether an answer helps | A task eval on [golden examples](#/l/11-evals/golden-datasets) |

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| Loss is `inf` or `nan` | The log of a probability that rounded to 0 | Compute the loss from the scores. Print the lowest probability given to a true token |
| Loss falls slowly and never gets low, with no error | Softmax applied before a function that expects logits | Feed scores `[2, 1, 0]` with target 0. You should see 0.408 |
| First loss is far above the log of the vocabulary size | The untrained model is sure of wrong tokens | Compare with `math.log(vocab_size)` before you train |
| Your loss and a paper's differ by a factor of 1.443 | Bits against nats | Convert: bits = nats × 1.443 |
| Loss is nearly 0 at once | The targets are not shifted: the model sees the token it must predict | Print one input and its targets side by side |
| Loss depends on batch size or text length | A sum where you meant a mean, or padding counted as real tokens | Check the reduction setting, and that padding is ignored |

### In production

- **Loss per token is a cheap drift signal for a model you host.** If the average surprise at incoming text rises, the text has changed. It does not tell you whether answers got worse.
- **Never average perplexities.** Average the losses, weighted by the number of tokens, and take `exp` once at the end.
- **Fix the measuring recipe.** GPT-2's 19.44 and 16.44 come from the same model. Record the text, the tokenizer, how much context each token saw and the unit, next to the number.
- **A low surprise is not a true statement.** The model finds its own text likely. That measures fluency, not facts.

### Harder exercises

1. Write `bits_per_character(text_words, given)`. It divides the total bits by the number of characters in the words that were predicted. Use it on `HELD_OUT`.
2. In the Play box, choose the world "All equal". Which slider setting reaches the floor, and what is the floor? Say why no other world with four words has a higher one.
3. Mix the world with noise: a world that gives `WORLD` 90% of the time and `EVEN` 10%. Compute its entropy. Is it higher or lower than 1.75? Explain in one line.
4. For the count model, search for the value of `extra` between 0.01 and 2 with the lowest loss on `HELD_OUT`. Then explain why you must not report that loss as the model's quality.

### Interview questions

**Explain cross-entropy loss to an engineer who does not do machine learning.**
For each token, look up the probability the model gave to the one that really came, take minus its log, and average. It is 0 for a model that is always certain and right, and grows without limit as the truth is called impossible.

**Why does a perfect model not reach a loss of 0?**
Because text is not fully predictable. The lowest possible value is the entropy of the text itself. Only the part above it, the KL divergence, comes from the model.

**Two classifiers have the same accuracy and very different losses. What does that tell you?**
Accuracy only sees which answer was on top. The one with the higher loss put very little belief on the truth in some cases. Look at those cases first: a few confident mistakes can be nearly all of the loss.

**A colleague's new model starts with a loss of 40 on a 50,000-token vocabulary. What do you say?**
Knowing nothing costs log(50,000), about 10.8 nats. A loss of 40 means strong belief in wrong tokens, so look at the initial scores and at the targets before training further.

**Can you compare the perplexity of two language models from two papers?**
Only with the same text, the same tokenizer and the same amount of context. Otherwise convert to bits per character on the same text, or do not compare.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="4 bits">

A model gave the word that came a probability of 1/16. What is the surprise in bits, and how would you explain the number without the word "logarithm"?

<div slot="answer">

4 bits. It takes four halvings to get from 1 to 1/16, so it is as unlikely as four heads in a row.

</div>
</recall-q>
<recall-q id="r2">

Cross-entropy is an average with two ingredients. Which one comes from the world and which from the model? What do you get when both are the same list?

<div slot="answer">

The world says how often each word comes. The model's probability sets the surprise at it. With the same list twice you get the entropy: the floor that no model can beat. What a real model pays above it is the KL divergence.

</div>
</recall-q>
<recall-q id="r3">

What is the training loss of a language model, in one sentence, and what would it be for a model that knows nothing about 50,257 tokens?

<div slot="answer">

The average of minus the log of the probability given to the token that really came. Knowing nothing gives `log(50257)`, about 10.8 nats, which is a perplexity of 50,257.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="shannon-1948-entropy,goodfellow-dl-information,pytorch-crossentropyloss,hf-perplexity,karpathy-nanogpt-loss"></res-list>
