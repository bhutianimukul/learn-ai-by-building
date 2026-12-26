---
id: 2-language-models/embeddings-from-scratch
title: Embeddings and cosine similarity
build: A table of word vectors that starts random and is trained, two rows at a time, until similar words lie close together.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["dot-product", "cosine-similarity"]
widget: embeddings-from-scratch
sources:
  - Mikolov, Chen, Corrado, Dean, Efficient Estimation of Word Representations in Vector Space | https://arxiv.org/abs/1301.3781 | 2013-01-16
  - Mikolov, Sutskever, Chen, Corrado, Dean, Distributed Representations of Words and Phrases and their Compositionality | https://arxiv.org/abs/1310.4546 | 2013-10-16
  - OpenAI GPT-2 small, config.json | https://huggingface.co/openai-community/gpt2/blob/main/config.json | opened 2026-12-26
  - Karpathy, nanoGPT model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
---

In [Embeddings](#/l/0-start/embeddings-map) you used vectors that somebody else had trained, and compared them with cosine. Here you make them. You start with a table of random numbers, one row for each word. You read simple sentences and move two rows at a time. Nobody tells the program what a word means, and still the animals end up in one place and the drinks in another.

### What runs on this page

Everything is computed in your browser, in plain Python. The text is made up: 1,200 sentences of four words, filled in from 18 patterns such as "the ANIMAL sleeps outside". It has 49 different words. That is far too small and too tidy to say anything about English. It is small enough to see how the method works.

## Predict

<predict-q id="p-tea" kind="choice">

The text has sentences such as `a glass of tea`, `he pours juice slowly` and `they drink cold milk`. `tea` stands next to `glass` 21 times. `tea` and `juice` are **never** in the same sentence. After training, which word lies closest to `tea`?

- `glass`, because they stand together so often
- <span data-correct>`juice`, although they never meet</span>
- Neither: the text never says that they have anything in common

<div slot="reveal">

**`juice`.** Its cosine with `tea` is 0.990. For `glass` it is 0.539.

Words do not become similar by meeting each other. They become similar by **meeting the same words**. Both `tea` and `juice` are poured, drunk, hot, cold and in a glass. That is the whole idea of this lesson.

</div>
</predict-q>

## Play

Each cell of the square is the cosine of two nouns: bright when their vectors point the same way. It starts as noise.

1. Press **Train 1,000 examples** a few times. When do the four blocks appear?
2. Choose `tea`, train to the end, and read its nearest words.
3. Choose `hot`. What is its nearest word? Is that what you would want from a search?
4. Press **New random start** and train again. Do the numbers of `tea` come back? Do its neighbours?

<word-table id="table"></word-table>

The player shows one real example and one invented one, for the word and the table above.

<flow-player flow="two-rows-move" input-from="#table" title="One example moves two rows"></flow-player>

## The idea

### An embedding is a row that you look up

A model cannot compute with the word `cat`. It can compute with a list of numbers. So give every word its own row in a table, and start with random numbers. "Look up the [[embedding]] of `cat`" means: take that row. It is a dictionary from a word to a list.

<predict-q id="p-size" kind="number" answer="392">

Our table has 49 words and 8 numbers for each. How many numbers does training have to find?

<div slot="reveal">

**392**, which is 49 × 8. They are [[parameters|parameter]] like any others. In a big language model this table is the first layer.

</div>
</predict-q>

The [bigram model](#/l/2-language-models/bigram-model) had a row for each symbol too. Its row held counts, and each column had a meaning. Here no column means anything on its own. Only the position of a row relative to the others counts.

### A word is known by its neighbours

Where should the rows go? We need a task that forces similar words together. Here it is: **given a word, say which words stand near it.**

`cat` and `dog` have the same neighbours in our text: `sleeps`, `feeds`, `hungry` and six more. If two words must give the same answers, the easiest way is to give them nearly the same row. Nobody asks for similarity. It falls out of the task. This recipe is the **[[skip-gram]]** model of [[word2vec]] (2013).

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 206" role="img" aria-label="Cat and dog never meet, but both stand next to sleeps, feeds and hungry. The same company pulls their two rows to the same place.">
  <text x="14" y="56" font-size="21">cat</text>
  <text x="14" y="136" font-size="21">dog</text>
  <text x="196" y="36" font-size="19">sleeps</text>
  <text x="196" y="96" font-size="19">feeds</text>
  <text x="196" y="156" font-size="19">hungry</text>
  <path class="ink" d="M52 48 L188 32 M52 52 L188 90 M52 56 L188 148 M54 128 L188 38 M54 131 L188 94 M54 134 L188 152"/>
  <path class="ink hl" d="M8 34 Q0 92 8 146 L48 146 Q58 92 48 34 Q26 28 8 34 Z"/>
  <text x="14" y="192" font-size="17">same company, same place</text>
</svg>
</figure>

### Real pair or invented pair?

Take two tables. The first holds the word vectors that we want. The second holds one row for each word in its other role, as a neighbour. For a pair such as (`cat`, `sleeps`):

1. Take row `cat` from table 1 and row `sleeps` from table 2.
2. Their [dot product](#/l/1-neural-networks/vectors-and-dot-products) is a score.
3. The [[sigmoid]] squeezes the score into a probability: "these two were seen together".
4. The pair is real, so the answer should be 1. Move both rows a little towards each other.

If we only did this, the model could say "yes" to everything. So after each real pair we invent a few, for example (`cat`, `pours`), and move those two rows apart. This is **[[negative sampling|negative-sampling-words]]**.

By hand, with two numbers for each row: `v = [0.5, 1.0]`, `c = [1.0, -0.5]`. The dot product is 0.5 − 0.5 = 0, and the sigmoid of 0 is 0.5.

<predict-q id="p-step" kind="number" answer="0.2" tolerance="0.001">

The pair is real, so the label is 1. The step is `rate × (label − probability)`, and the rate is 0.4. How large is the step?

<div slot="reveal">

**0.2**, which is 0.4 × (1 − 0.5). Now add 0.2 × `c` to `v`, and 0.2 × the old `v` to `c`:

`v` becomes `[0.7, 0.9]` and `c` becomes `[1.1, -0.3]`. Their dot product is now 0.77 − 0.27 = 0.5, and the probability is 0.622. For an invented pair the label is 0, the step is negative, and the rows move apart.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**.

Already loaded: `TEXT` (the sentences, as lists of words), `WORDS` (all 49), `dot`, `sigmoid`, `cosine`, `dice(seed)`, `new_table(size, roll)` for a random table, and `make_drawer()`, which gives a function that draws a random word.

### Step 1: examples from a sentence

A window of 2 means: a neighbour is at most two places away.

<py-cell id="s1-pairs" title="Step 1 · word and neighbour" uses="word_space">
<script type="text/x-python" data-part="starter">
def pairs_of(sentence, window=2):
    pairs = []
    for i in range(len(sentence)):
        first = max(0, i - window)
        last = min(len(sentence) - 1, ____)
        for j in range(first, last + 1):
            if ____:                                  # a word is not its own neighbour
                pairs.append((sentence[i], sentence[j]))
    return pairs

print(pairs_of(["the", "cat", "sleeps", "outside"]))
examples = [pair for sentence in TEXT for pair in pairs_of(sentence)]
print(len(examples), "examples")
</script>
<script type="text/x-python" data-part="solution">
def pairs_of(sentence, window=2):
    pairs = []
    for i in range(len(sentence)):
        first = max(0, i - window)
        last = min(len(sentence) - 1, i + window)
        for j in range(first, last + 1):
            if j != i:                                # a word is not its own neighbour
                pairs.append((sentence[i], sentence[j]))
    return pairs

print(pairs_of(["the", "cat", "sleeps", "outside"]))
examples = [pair for sentence in TEXT for pair in pairs_of(sentence)]
print(len(examples), "examples")
</script>
<script type="text/x-python" data-part="check">
_p = pairs_of(["a", "b", "c", "d"])
assert ("a", "a") not in _p, "A word was paired with itself. Skip the case where j and i are the same place."
assert ("a", "c") in _p, "c is two places after a, so (a, c) should be an example. The window reaches to i + window."
assert ("a", "d") not in _p, "d is three places after a, too far for a window of 2."
assert len(_p) == 10, f"Four words give 10 examples with a window of 2. Yours gives {len(_p)}."
assert ("x", "x") in pairs_of(["x", "x"]), "If the same word comes twice in a sentence, that is a real pair. Compare the places i and j, not the words."
</script>
<div data-hint>The window reaches as far to the right as to the left: <code>i + window</code>.</div>
<div data-hint><code>j != i</code></div>
</py-cell>

### Step 2: one example moves two rows

<py-cell id="s2-nudge" title="Step 2 · nudge" uses="word_space">
<script type="text/x-python" data-part="starter">
def nudge(v, c, label, rate):
    """Moves both lists in place. label: 1 for a real pair, 0 for an invented one."""
    p = sigmoid(dot(v, c))
    step = rate * ____
    for k in range(len(v)):
        old = v[k]
        v[k] += step * ____
        c[k] += step * ____

v, c = [0.5, 1.0], [1.0, -0.5]
nudge(v, c, 1, 0.4)
print([round(x, 3) for x in v], [round(x, 3) for x in c], "probability now", round(sigmoid(dot(v, c)), 3))
</script>
<script type="text/x-python" data-part="solution">
def nudge(v, c, label, rate):
    """Moves both lists in place. label: 1 for a real pair, 0 for an invented one."""
    p = sigmoid(dot(v, c))
    step = rate * (label - p)
    for k in range(len(v)):
        old = v[k]
        v[k] += step * c[k]
        c[k] += step * old

v, c = [0.5, 1.0], [1.0, -0.5]
nudge(v, c, 1, 0.4)
print([round(x, 3) for x in v], [round(x, 3) for x in c], "probability now", round(sigmoid(dot(v, c)), 3))
</script>
<script type="text/x-python" data-part="check">
_v, _c = [0.5, 1.0], [1.0, -0.5]
nudge(_v, _c, 1, 0.4)
assert sigmoid(dot(_v, _c)) > 0.5, "This pair is real, so its probability should go up. It went down. The step is rate * (label - p)."
assert abs(_v[0] - 0.7) < 1e-9 and abs(_v[1] - 0.9) < 1e-9, f"v should become [0.7, 0.9]: v moves by step times c. Yours is {_v}."
assert abs(_c[0] - 1.1) < 1e-9 and abs(_c[1] + 0.3) < 1e-9, f"c should become [1.1, -0.3]. Yours is {_c}. It moves by step times the OLD v, so use old."
_v, _c = [1.0, 0.0], [1.0, 0.0]
nudge(_v, _c, 0, 0.4)
assert dot(_v, _c) < 1, "For an invented pair (label 0) the two rows should move apart."
</script>
<div data-hint>What should come out, minus what came out: <code>(label - p)</code>.</div>
<div data-hint>Each row moves along the other one: <code>v</code> by <code>c[k]</code>, <code>c</code> by <code>old</code>.</div>
</py-cell>

### Step 3: train the table

For each real pair, four invented ones. `draw(roll())` gives a random word.

<py-cell id="s3-train" title="Step 3 · train" uses="word_space" needs="s1-pairs,s2-nudge">
<script type="text/x-python" data-part="starter">
def train(examples, size=8, passes=2, fakes=4, rate=0.05, seed=1):
    roll, draw = dice(seed), make_drawer()
    vectors, contexts = new_table(size, roll), new_table(size, roll)
    for _ in range(passes):
        for word, near in examples:
            nudge(vectors[word], contexts[near], ____, rate)          # seen together
            for _ in range(fakes):
                nudge(vectors[word], ____, 0, rate)                   # a random partner
    return vectors, contexts

before, _ = train(examples, passes=0)
vectors, contexts = train(examples)
for a, b in [("cat", "dog"), ("tea", "juice"), ("tea", "glass"), ("cat", "tea")]:
    print(f"{a:4} {b:6} start {cosine(before[a], before[b]):6.3f}   trained {cosine(vectors[a], vectors[b]):6.3f}")
</script>
<script type="text/x-python" data-part="solution">
def train(examples, size=8, passes=2, fakes=4, rate=0.05, seed=1):
    roll, draw = dice(seed), make_drawer()
    vectors, contexts = new_table(size, roll), new_table(size, roll)
    for _ in range(passes):
        for word, near in examples:
            nudge(vectors[word], contexts[near], 1, rate)             # seen together
            for _ in range(fakes):
                nudge(vectors[word], contexts[draw(roll())], 0, rate) # a random partner
    return vectors, contexts

before, _ = train(examples, passes=0)
vectors, contexts = train(examples)
for a, b in [("cat", "dog"), ("tea", "juice"), ("tea", "glass"), ("cat", "tea")]:
    print(f"{a:4} {b:6} start {cosine(before[a], before[b]):6.3f}   trained {cosine(vectors[a], vectors[b]):6.3f}")
</script>
<script type="text/x-python" data-part="check">
_real = sigmoid(dot(vectors["cat"], contexts["sleeps"]))
_never = sigmoid(dot(vectors["cat"], contexts["tastes"]))
assert _real > _never, "The model finds (cat, tastes), which never happened, more likely than (cat, sleeps). A real pair has the label 1."
assert _never < 0.1, f"(cat, tastes) never happened, but it gets {_never:.2f}. The invented partner comes from the second table: contexts[draw(roll())]."
assert cosine(vectors["cat"], vectors["dog"]) > 0.95, f"cat and dog should be close, about 0.996. Yours: {cosine(vectors['cat'], vectors['dog']):.3f}."
assert abs(cosine(vectors["cat"], vectors["tea"]) - 0.116) < 0.05, f"cat and tea should be far apart, about 0.12. Yours: {cosine(vectors['cat'], vectors['tea']):.3f}. Is the random partner a row of contexts?"
</script>
<div data-hint>A real pair gets the label 1.</div>
<div data-hint>A random word is <code>draw(roll())</code>. Its row is in the second table: <code>contexts[draw(roll())]</code>.</div>
</py-cell>

`cat` and `dog` went from −0.163 to 0.996, `tea` and `juice` to 0.990. `cat` and `tea` stay apart at 0.116.

### Step 4: ask the table

<py-cell id="s4-nearest" title="Step 4 · nearest words" uses="word_space" needs="s1-pairs,s2-nudge,s3-train">
<script type="text/x-python" data-part="starter">
def nearest_words(vectors, word, top=3):
    scored = [(____, other) for other in vectors if ____]
    scored.sort(reverse=True)                         # highest cosine first
    return scored[:top]

for word in ["cat", "tea", "bus", "soup", "eat"]:
    print(f"{word:5}", [(other, round(score, 2)) for score, other in nearest_words(vectors, word)])
</script>
<script type="text/x-python" data-part="solution">
def nearest_words(vectors, word, top=3):
    scored = [(cosine(vectors[word], vectors[other]), other) for other in vectors if other != word]
    scored.sort(reverse=True)                         # highest cosine first
    return scored[:top]

for word in ["cat", "tea", "bus", "soup", "eat"]:
    print(f"{word:5}", [(other, round(score, 2)) for score, other in nearest_words(vectors, word)])
</script>
<script type="text/x-python" data-part="check">
_toy = {"a": [1.0, 0.0], "b": [9.0, 9.0], "c": [2.0, 0.1], "d": [-1.0, 0.0]}
_n = [w for _, w in nearest_words(_toy, "a")]
assert "a" not in _n, "Every word is its own nearest word, with a cosine of 1. Leave it out."
assert _n[0] != "b", "b came first because its vector is long. Use cosine, which looks only at the direction, and not dot."
assert _n == ["c", "b", "d"], f"For the toy table the order should be c, b, d. Yours is {_n}."
assert {w for _, w in nearest_words(vectors, "cat")} == {"dog", "cow", "horse"}, "The three words nearest to cat should be the other animals."
</script>
<div data-hint>Compare the row of <code>word</code> with the row of <code>other</code>, using <code>cosine</code>.</div>
<div data-hint><code>cosine(vectors[word], vectors[other])</code>, for every <code>other != word</code>.</div>
</py-cell>

For all 16 nouns, the nearest noun is from the same group. Before training that was true for 1 of 16. Verbs are looser: the nearest word to `eat` is `cooks`, at 0.75.

## Break it

<break-it id="b1">

**Experiment 1: only real pairs.** Set `fakes=0`. Training is five times shorter, and the model gets nearly every real pair right.

<predict-q id="b1-p" kind="choice">

What does this model say about pairs that never occur, such as (`cat`, `tastes`)?

- Close to 0: it never saw them
- Exactly 0.5: it has no opinion
- <span data-correct>Mostly "seen together", with high probability</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · no invented pairs" uses="word_space">
<script type="text/x-python" data-part="starter">
seen = set(PAIRS)
strangers = [(a, b) for a in WORDS for b in WORDS if a != b and (a, b) not in seen]

for fakes in (4, 0):
    vectors, contexts = train_table(fakes=fakes, seed=2)
    belief = lambda pairs: sum(sigmoid(dot(vectors[a], contexts[b])) for a, b in pairs) / len(pairs)
    close = [cosine(vectors[a], vectors[b]) > 0.9 for a in WORDS for b in WORDS if a < b]
    print(f"{fakes} fakes   real pairs {belief(sorted(seen)):.2f}   pairs that never occur {belief(strangers):.2f}   word pairs with cosine above 0.9: {sum(close) / len(close):.0%}")
</script>
</py-cell>

<div slot="why">

**It gives them 0.90 on average**, against 0.03 with invented pairs. With two other random starts it was 0.64 and 0.88. Nothing ever told it "no", so "yes" became the answer to nearly everything. Its rows crowd together: 28% of all word pairs have a cosine above 0.9, and not 3%.

On the training examples alone it looks excellent: 0.98 for real pairs. A test made only of positive cases always looks like this. It is a monitor that has never been shown a healthy system and calls everything an outage.

(In this tidy text the nouns still find their own group. The damage is in what the model believes about everything else.)

</div>
</break-it>

<break-it id="b2">

**Experiment 2: opposites.** `hot` and `cold` mean opposite things. They are never in the same sentence.

<predict-q id="b2-p" kind="choice">

What is the cosine of `hot` and `cold` after training?

- Near −1: they are opposites
- Near 0: they have nothing to do with each other
- <span data-correct>Near 1</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · hot and cold" uses="word_space">
<script type="text/x-python" data-part="starter">
vectors, contexts = train_table()
for a, b in [("hot", "cold"), ("cat", "dog"), ("hot", "soup"), ("hot", "sleeps")]:
    print(f"{a:4} {b:7} {cosine(vectors[a], vectors[b]):.3f}")
print("neighbours of hot: ", sorted({b for a, b in PAIRS if a == "hot"}))
print("neighbours of cold:", sorted({b for a, b in PAIRS if a == "cold"}))
</script>
</py-cell>

<div slot="why">

**0.984.** The two have the same neighbours, word for word. To this method they are as alike as `cat` and `dog`.

"Close" means "can stand in the same place". It does not mean "says the same". Trained sentence models inherit some of this. The small one in [Embeddings](#/l/0-start/embeddings-map) scores "I love this movie." and "I do not love this movie." at about 0.70. So never use closeness alone to decide whether two statements agree, or whether "cancel my order" and "do not cancel my order" are the same request.

</div>
</break-it>

## In real models

**The first layer of a language model is this table.** GPT-2 small has 50,257 tokens and 768 numbers for each: 38.6 million numbers, in a model of about 124 million. In Karpathy's nanoGPT it is one line: `wte = nn.Embedding(config.vocab_size, config.n_embd)`.

**It is trained by another task.** In a language model there are no invented pairs. The table is one of many layers, and it is moved by the slope of the next-token loss, like everything else. The effect is related: tokens that call for the same continuations get similar rows. You will do exactly that in [an MLP language model](#/l/2-language-models/mlp-language-model).

**A row is not the meaning in context.** `bank` has one row, by the river and in the city. Working out which one is meant is the job of the layers after it.

**word2vec made this cheap.** Its authors reported "less than a day to learn high quality word vectors from a 1.6 billion words data set" in 2013. The same paper also recalls earlier work showing that directions carry something: King minus Man plus Woman "results in a vector that is closest to the vector representation of the word Queen". Our text has no such pairs, so we cannot show that here.

**What to take to work:**

- Embeddings reflect the text they came from, its habits and its prejudices included.
- Similar means "used in the same way". Check negations and opposites before you rely on it.
- Two trainings give two different spaces. Never compare vectors across them.

## Go deeper

### Where the nudge comes from

It is [gradient descent](#/l/1-neural-networks/gradient-descent) on [cross-entropy](#/l/1-neural-networks/entropy-and-cross-entropy) for a yes/no question. Call the score $s = v \cdot c$ and the probability $p = \sigma(s)$. The label $y$ is 1 or 0. The loss of one example is

$$L = -y \log p - (1 - y) \log (1 - p)$$

Its slope for the score is $p - y$: what the model said, minus what was true. The score is a sum of products $v_k c_k$, so moving $v_k$ a little moves the score by $c_k$. Chain the two:

$$\frac{\partial L}{\partial v_k} = (p - y)\, c_k \qquad \frac{\partial L}{\partial c_k} = (p - y)\, v_k$$

Step against the slope with a rate, and you have your `nudge`. It is [logistic regression](#/l/1-neural-networks/logistic-regression) in which the inputs are learned too.

Look at which numbers move. One real and four invented pairs touch at most 1 row of the first table and 5 of the second. The other rows have a slope of 0. That is why embedding tables of any size train quickly for each example, and why a word that never comes keeps its random numbers forever.

### Why invent pairs at all?

The direct way is a softmax: "which of all the words is the neighbour?" That needs a score for every word in the vocabulary, for every example. With 50,000 words it is 50,000 dot products. One real and four invented pairs need 5.

The paper reports that 5 to 20 invented pairs "are useful for small training datasets", and that 2 to 5 can be enough for large ones.

### Exercise: who gets drawn as a fake?

Drawing by frequency would mostly give `the`. Drawing all words equally would waste rare ones. The paper settled on a compromise: raise each count to the power 3/4 first. It "outperformed significantly" both other choices.

<py-cell id="d1-noise" title="Harder 1 · the power 3/4" uses="word_space">
<script type="text/x-python" data-part="starter">
def shares(counts, power):
    """word -> its chance of being drawn"""
    raised = {w: ____ for w, n in counts.items()}
    total = ____
    return {w: r / total for w, r in raised.items()}

for word in ["the", "tea", "waits"]:
    row = [shares(COUNTS, power)[word] for power in (1, 0.75, 0)]
    print(f"{word:6} seen {COUNTS[word]:3} times   by frequency {row[0]:.3f}   power 3/4 {row[1]:.3f}   all equal {row[2]:.3f}")
</script>
<script type="text/x-python" data-part="solution">
def shares(counts, power):
    """word -> its chance of being drawn"""
    raised = {w: n ** power for w, n in counts.items()}
    total = sum(raised.values())
    return {w: r / total for w, r in raised.items()}

for word in ["the", "tea", "waits"]:
    row = [shares(COUNTS, power)[word] for power in (1, 0.75, 0)]
    print(f"{word:6} seen {COUNTS[word]:3} times   by frequency {row[0]:.3f}   power 3/4 {row[1]:.3f}   all equal {row[2]:.3f}")
</script>
<script type="text/x-python" data-part="check">
_s = shares({"often": 16, "rare": 1}, 0.75)
assert abs(sum(_s.values()) - 1) < 1e-9, f"The shares should add up to 1. Yours add up to {sum(_s.values()):.3f}. Divide by the sum of the raised counts, not of the plain ones."
assert abs(_s["often"] - 8 / 9) < 1e-9, f"16 to the power 3/4 is 8, and 1 stays 1. So the frequent word should get 8/9 = 0.889. Yours is {_s['often']:.3f}."
</script>
<div data-hint>"To the power" is <code>**</code> in Python: <code>n ** power</code>.</div>
<div data-hint>The total is the sum of the raised counts: <code>sum(raised.values())</code>.</div>
</py-cell>

`the` falls from 0.081 to 0.059. `waits` rises from 0.011 to 0.014. In our small text the effect is slight. In a real one, where a common word can be a million times more frequent than a rare one, that ratio becomes about 32,000.

### Exercise: could we simply have counted?

A bigram row of counts is a vector as well. So take, for each word, how often each of the 49 words stood near it, and compare those rows with cosine. No training.

<py-cell id="d2-counts" title="Harder 2 · rows of counts" uses="word_space">
<script type="text/x-python" data-part="starter">
def count_rows(pairs):
    """word -> 49 counts: how often each word of WORDS stood near it"""
    place = {w: i for i, w in enumerate(WORDS)}
    rows = {w: [0] * len(WORDS) for w in WORDS}
    for word, near in pairs:
        ____
    return rows

rows = count_rows(PAIRS)
trained, _ = train_table()
for a, b in [("cat", "dog"), ("tea", "juice"), ("cat", "bus"), ("cat", "tea")]:
    print(f"{a:4} {b:6} counted {cosine(rows[a], rows[b]):.3f}   trained {cosine(trained[a], trained[b]):.3f}")
print("numbers for each word:", len(rows["cat"]), "against", len(trained["cat"]))
</script>
<script type="text/x-python" data-part="solution">
def count_rows(pairs):
    """word -> 49 counts: how often each word of WORDS stood near it"""
    place = {w: i for i, w in enumerate(WORDS)}
    rows = {w: [0] * len(WORDS) for w in WORDS}
    for word, near in pairs:
        rows[word][place[near]] += 1
    return rows

rows = count_rows(PAIRS)
trained, _ = train_table()
for a, b in [("cat", "dog"), ("tea", "juice"), ("cat", "bus"), ("cat", "tea")]:
    print(f"{a:4} {b:6} counted {cosine(rows[a], rows[b]):.3f}   trained {cosine(trained[a], trained[b]):.3f}")
print("numbers for each word:", len(rows["cat"]), "against", len(trained["cat"]))
</script>
<script type="text/x-python" data-part="check">
_r = count_rows([("cat", "the"), ("cat", "the"), ("the", "cat")])
_i, _j = WORDS.index("the"), WORDS.index("cat")
assert _r["cat"][_i] == 2, f"cat stood near the twice, so its row needs a 2 in the column of the. Yours has {_r['cat'][_i]}. Add 1 to rows[word][place[near]]."
assert _r["the"][_j] == 1 and sum(_r["the"]) == 1, "Only the row of the first word of a pair changes, in the column of the second."
</script>
<div data-hint>The row is <code>rows[word]</code>. The column is <code>place[near]</code>.</div>
<div data-hint><code>rows[word][place[near]] += 1</code></div>
</py-cell>

Counting does the job here too: `cat` and `dog` 0.998, and every noun finds its group. So the *information* is in the counts. What training adds is a smaller size. Our counts need 49 numbers for each word, and with 50,000 words it would be 50,000, nearly all of them 0. The trained rows need 8 here, and 300 in many of the paper's tests. Squeezing also forces words to share columns, which can link words that were never counted together.

### The numbers mean nothing on their own

Train twice, with seeds 1 and 2. In both runs `cat` and `dog` are at 0.98 or more. But the cosine of `cat` from run 1 with `cat` from run 2 is **0.388**. Turn every vector by the same angle and all the dot products stay as they were, so the loss cannot prefer one direction. Each run settles somewhere else.

In production this is a classic outage. Somebody updates the embedding model and re-embeds new documents only. Old and new vectors have the same length, nothing raises an error, and search quality collapses. The repair is to embed every document again with the new model.

### How many numbers for each word?

| size | nearest noun in the right group | average cosine inside a group | across groups |
|---|---|---|---|
| 2 | 15 of 16 | 0.999 | 0.512 |
| 8 | 16 of 16 | 0.987 | 0.304 |
| 16 | 16 of 16 | 0.982 | 0.301 |

One run each, seed 1. Two numbers are a crowded map: with other starts it was 8 and 14 of 16. More than 8 buys nothing for a text with four groups. Real vocabularies have far more to say, and more text to say it with.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Everything is similar to everything | No invented pairs, or far too few | Score some pairs that never occur |
| Neighbours look random | Too few examples for that word, or the wrong row number | Count how often the word came |
| The nearest word is the word itself | The query was not left out | The first cosine is exactly 1 |
| Frequent words win every search | Dot product where cosine was meant | Compare the lengths of the vectors |
| Good neighbours yesterday, nonsense today | Vectors of two trainings mixed | Store the model's name and version with every vector |
| `c` moves by the new `v` | The old value was overwritten first | Work one example by hand, as in step 2 |

### In production

- **Unknown words have no row.** word2vec can say nothing about a word it never saw. Language models avoid this with [pieces of words](#/l/2-language-models/tokenization-bpe): every text can be cut into tokens that have a row.
- **Rare tokens have poor rows.** They were moved only a few times. Product codes and names are the usual victims, which is one reason to keep keyword search beside vector search.
- **Bias travels.** If a text puts some jobs near one gender, so will the vectors. Test for it before you rank people or their documents.
- **Frequent words cost most and teach least.** The paper drops many occurrences of words such as `the` and reports a speedup of "around 2x - 10x", with better vectors for rarer words.

### Harder exercises

1. Set the window to 1 (use your `pairs_of`). Does `tea` come closer to `glass` or not? Explain with their neighbours.
2. Add 200 sentences in which `bat` is an animal and 200 in which it is something you buy. Where does its row land?
3. Use the sum of both tables' rows as the word vector and compare the neighbours.

### Interview questions

**What is an embedding layer?**
A table with one learned row for each token. The forward pass picks rows by id. It is the same as multiplying by a [[one-hot]] vector, without the wasted work. Only the rows that were picked get a slope.

**Why do words that never occur together get similar vectors?**
Because they occur with the same other words. The training task asks for a word's neighbours, so two words with the same neighbours need the same answers, and get nearly the same row.

**What does negative sampling do, and what happens without it?**
It replaces a softmax over the whole vocabulary by a few yes/no questions: the real neighbour and some random words. Without the invented pairs nothing says "no". Our model then gave pairs that never occur 0.90 on average, and not 0.03.

**Cosine or dot product?**
Cosine compares directions only. The dot product also rewards long vectors. For unit-length vectors they are the same. Use the one the vectors were trained with.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

`tea` and `juice` never stand in the same sentence. Why do their vectors end up at a cosine of 0.99?

<div slot="answer">

They stand next to the same other words. The task is to predict a word's neighbours, and equal answers need nearly equal rows.

</div>
</recall-q>
<recall-q id="r2">

What happens to the two rows for a real pair, and for an invented one? How large is the move?

<div slot="answer">

Real: each moves towards the other. Invented: apart. The step is rate × (label − probability), times the other row. A pair that is already right hardly moves.

</div>
</recall-q>
<recall-q id="r3">

Name two things that a high cosine between two embeddings does not tell you.

<div slot="answer">

That the two mean the same: `hot` and `cold` had 0.984. And nothing at all if the vectors come from two different trainings: `cat` against `cat` was 0.388.

</div>
</recall-q>
</recall-set>

Next: [an MLP language model](#/l/2-language-models/mlp-language-model), where such a table becomes the first layer of a network that writes names.

## Resources

<res-list ids="word2vec-paper-2013,mikolov-negative-sampling-2013,alammar-illustrated-word2vec"></res-list>
