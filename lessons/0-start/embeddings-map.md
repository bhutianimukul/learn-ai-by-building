---
id: 0-start/embeddings-map
title: Embeddings
build: A similarity score and a small search by meaning, run on real embeddings of your own sentences.
minutes: 20
moving: false
checked: 2026-12-25
review_after: 2027-06-23
needs: ["python-comprehensions"]
widget: embeddings-map
sources:
  - Reimers and Gurevych, Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks | https://arxiv.org/abs/1908.10084 | 2019-08-27
  - sentence-transformers, all-MiniLM-L6-v2 model card | https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2 | opened 2026-12-25
  - Xenova, all-MiniLM-L6-v2 (ONNX weights for Transformers.js) | https://huggingface.co/Xenova/all-MiniLM-L6-v2 | opened 2026-12-25
  - Hugging Face, Transformers.js pipelines API (FeatureExtractionPipeline) | https://huggingface.co/docs/transformers.js/api/pipelines | opened 2026-12-25
  - sentence-transformers, paraphrase-multilingual-MiniLM-L12-v2 model card | https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2 | opened 2026-12-25
  - Mikolov, Chen, Corrado, Dean, Efficient Estimation of Word Representations in Vector Space (word2vec) | https://arxiv.org/abs/1301.3781 | 2013-01-16
  - Kusupati et al., Matryoshka Representation Learning | https://arxiv.org/abs/2205.13147 | 2022-05-26
  - Ethayarajh, How Contextual are Contextualized Word Representations? | https://arxiv.org/abs/1909.00512 | 2019-09-02
  - Radovanović, Nanopoulos, Ivanović, Hubs in Space, JMLR 11 | https://jmlr.org/papers/v11/radovanovic10a.html | 2010
  - Muennighoff, Tazi, Magne, Reimers, MTEB: Massive Text Embedding Benchmark | https://arxiv.org/abs/2210.07316 | 2022-10-13
  - MTEB leaderboard, English v2 | https://mteb-leaderboard.hf.space/benchmark/MTEB-eng-v2 | opened 2026-12-25
  - MTEB leaderboard, home | https://huggingface.co/spaces/mteb/leaderboard | opened 2026-12-25
  - Anthropic, Embeddings | https://platform.claude.com/docs/en/build-with-claude/embeddings | opened 2026-12-25
  - Voyage AI, Pricing | https://docs.voyageai.com/docs/pricing | opened 2026-12-25
  - Voyage AI, embeddings documentation | https://docs.voyageai.com/docs/embeddings | opened 2026-12-25
  - OpenAI, Vector embeddings guide | https://developers.openai.com/api/docs/guides/embeddings | opened 2026-12-25
  - OpenAI, Pricing | https://developers.openai.com/api/docs/pricing | opened 2026-12-25
  - Google, Gemini API: Embeddings | https://aistudio.google.com/docs/embeddings | opened 2026-12-25
  - Google, Gemini API: Pricing | https://aistudio.google.com/docs/pricing | opened 2026-12-25
  - Google, Gemini API: Deprecations | https://aistudio.google.com/docs/deprecations | opened 2026-12-25
  - Cohere, Embed models | https://docs.cohere.com/docs/cohere-embed | opened 2026-12-25
  - Cohere, Pricing | https://cohere.com/pricing | opened 2026-12-25
  - Yelp Engineering, Beyond the Menu Tree | https://engineeringblog.yelp.com/2026/05/beyond-menu-tree.html | 2026-05-27
  - Swiggy Bytes, Improving search relevance in hyperlocal food delivery using (small) language models | https://medium.com/swiggy-bytes/improving-search-relevance-in-hyperlocal-food-delivery-using-small-language-models-ecda2acc24e6 | 2024-03-13
  - 3Blue1Brown, Transformers, the tech behind LLMs | https://www.youtube.com/watch?v=wjZofJX0v4M | 2024-04-01
---

A computer cannot compare two sentences by meaning. It can compare numbers. An [[embedding]] turns a piece of text into a list of numbers, so that texts which mean similar things get similar lists. Search by meaning, document question answering and every language model are built on this. In this lesson you compute "how similar" by hand, then in code, on real embeddings.

## Predict

<predict-q id="p-bank" kind="choice">

A model reads three sentences and must say which pair is closer in meaning. Which pair will it score higher?

- **A.** `We sat on the bank of the river.` and `The bank approved my loan.` They share the word *bank*.
- <span data-correct>**B.** `The bank approved my loan.` and `She asked a lender for money to buy a house.` They share no word that carries meaning.</span>
- **C.** Both pairs get the same score.

<div slot="reveal">

**B.** The small model on this page scores pair B at about **0.48** and pair A at about **0.34**, on a scale where 1 is "the same" and 0 is "nothing in common". So it is not matching words.

But 0.34 is not 0 either. Unrelated sentences score about 0.05 with this model, so the shared word still pulled the river and the loan together. Keep both facts.

</div>
</predict-q>

## Play

Ten sentences, in three rough groups, with traps in them. Press **Load the embedding model** in the box below. It downloads about 29 MB once, then runs in your browser. Nothing you type leaves your machine.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 236" role="img" aria-label="A sentence becomes a list of 384 numbers, and that list is one point in a space.">
  <text x="12" y="28" font-size="19">"The bank approved my loan."</text>
  <text x="222" y="52" font-size="15" class="soft">text</text>
  <path class="ink" d="M40 40 L40 62 M33 54 L40 64 L47 54"/>
  <text x="12" y="92" font-size="19">[0.02, 0.07, 0.02, -0.02, …]</text>
  <text x="12" y="114" font-size="16" class="soft">384 numbers</text>
  <path class="ink" d="M40 124 L40 146 M33 138 L40 148 L47 138"/>
  <path class="ink hl" d="M34 176 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0"/>
  <text x="62" y="183" font-size="21">one point</text>
  <text x="12" y="220" font-size="17" class="soft">near other texts that mean the same</text>
</svg>
</figure>

Each sentence becomes a list of 384 numbers. The map draws each list as a point. The table scores every pair of sentences: 1 means "the same", about 0 means "nothing in common". Try three things:

1. **Click sentence 6**, `The bank approved my loan.` The panel **Nearest to this sentence** puts the lender first, at about 0.48, though they share no words. The river bank gets about 0.34.
2. **Find sentence 7 on the map**, `She asked a lender…`. It sits about as close to the picnic (5) as to the loan (6). But the table gives 7 with 6 about 0.48, and 7 with 5 about 0.02. Squeezing 384 numbers into 2 bends distances. The line under the map says how much survived: about 48%. **The map is a sketch. The table is the truth.**
3. **Change a sentence**, or press **Add a sentence** and write your own. Everything recomputes.

<embed-map id="em" query="Where can I borrow money?">
<script type="application/json" data-part="sentences">
[
  "How do I reset my password?",
  "I can't sign in to the account.",
  "I forgot my login details.",
  "We sat on the bank of the river.",
  "We had a picnic beside the stream.",
  "The bank approved my loan.",
  "She asked a lender for money to buy a house.",
  "I love this movie.",
  "I do not love this movie.",
  "This film is wonderful."
]
</script>
<script type="application/json" data-part="extras">
{
  "Add two Hindi sentences": ["मुझे यह फ़िल्म बहुत पसंद है।", "आज मौसम बहुत अच्छा है।"]
}
</script>
</embed-map>

Now a search. **Search by meaning**, at the bottom of the box above, holds a question: `Where can I borrow money?`. Press **Search**. The sentences are listed by score, and an animation of that search appears here. Play it. It stops once to ask you something.

<flow-player flow="embed-search" input-from="#em" title="A search by meaning, one score at a time"></flow-player>

That is [[semantic search]]: finding text by meaning instead of by matching words. The rest of this lesson is the arithmetic behind the one number it sorts by.

## The idea

### A list of numbers is a position

Start with a toy that fits on paper. Give every sentence just two numbers, chosen by hand: how much it is about **money**, and how much it is about **water**.

```
"Where can I borrow money?"           [1.0, 0.0]
"The bank approved my loan."          [0.9, 0.1]
"We sat on the bank of the river."    [0.2, 0.9]
```

A list of numbers like this is called a [[vector]]. Read it as a position: `[0.9, 0.1]` is the point 0.9 steps along the money direction and 0.1 steps up the water direction. Or draw it as an arrow from `[0, 0]` to that point. The count of numbers is the number of [[dimensions|dimension]]: these have 2, the real ones have 384.

<figure class="hand-note">
<svg viewBox="0 0 440 250" role="img" aria-label="Three arrows from the same starting point. The question and the loan sentence point almost the same way, along the money direction. The river sentence points up, along the water direction.">
  <path class="ink" d="M50 210 L400 210 M392 204 L402 210 L392 216"/>
  <path class="ink" d="M50 210 L50 24 M44 32 L50 22 L56 32"/>
  <text x="340" y="238" font-size="17" class="soft">money →</text>
  <text x="8" y="20" font-size="17" class="soft">water ↑</text>
  <path class="ink hl" d="M50 210 L350 210 M340 203 L352 210 L340 217"/>
  <text x="250" y="198" font-size="17">question [1.0, 0.0]</text>
  <path class="ink" d="M50 210 L320 180 M309 174 L322 180 L311 188"/>
  <text x="250" y="166" font-size="17">loan [0.9, 0.1]</text>
  <path class="ink" d="M50 210 L110 34 M102 44 L110 32 L116 46"/>
  <text x="122" y="44" font-size="17">river [0.2, 0.9]</text>
  <path class="ink hl" d="M110 210 Q112 190 70 152"/>
  <text x="118" y="150" font-size="16" class="soft">big angle:</text>
  <text x="118" y="170" font-size="16" class="soft">they disagree</text>
</svg>
</figure>

The question and the loan point almost the same way. The river points somewhere else. "Similar meaning" has become "similar direction", and direction is something you can compute.

### The dot product

The one operation in this lesson: **multiply the numbers in matching positions, then add.** It is called the [[dot product]].

```
question · loan  =  1.0 × 0.9  +  0.0 × 0.1  =  0.9
```

<predict-q id="i-dot" kind="number" answer="0.2" tolerance="0.001">

Your turn. The question is `[1.0, 0.0]` and the river sentence is `[0.2, 0.9]`. What is their dot product?

<div slot="reveal">

**0.2.** `1.0 × 0.2 + 0.0 × 0.9 = 0.2`.

The result is large when both lists are large in the same positions. The question is all money and the river is nearly all water, so little survives the multiplication.

</div>
</predict-q>

There is a catch. Double the loan vector to `[1.8, 0.2]`. It points exactly the same way, but the dot product with the question doubles to 1.8. A dot product mixes two things: how well the directions agree, and how long the arrows are. We want only the first.

### Length, then cosine

The length of an arrow is Pythagoras: square each number, add, take the square root. For `[3, 4]` that is √(9 + 16) = √25 = **5**.

<predict-q id="i-len" kind="number" answer="1" tolerance="0.001">

What is the length of `[0.6, 0.8]`?

<div slot="reveal">

**1.** `0.6 × 0.6 + 0.8 × 0.8 = 0.36 + 0.64 = 1`, and √1 = 1. A vector of length 1 is called a [[unit vector]]. The real embeddings on this page all have length 1.

</div>
</predict-q>

Now divide the lengths out of the dot product. What is left is direction only. This is [[cosine similarity]]:

```
cosine(a, b)  =  (a · b) / (length of a × length of b)
```

By hand, for `[1, 0]` and `[1, 1]`: the dot product is 1. The lengths are 1 and √2 ≈ 1.414. So the cosine is 1 / 1.414 ≈ **0.707**.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Two arrows from one point with the angle between them marked. Cosine says how much they agree: 1 for the same direction, 0 for a right angle, minus 1 for opposite.">
  <path class="ink" d="M30 170 L250 170 M240 163 L252 170 L240 177"/>
  <text x="230" y="194" font-size="18">a</text>
  <path class="ink" d="M30 170 L180 40 M168 44 L182 38 L176 52"/>
  <text x="190" y="42" font-size="18">b</text>
  <path class="ink hl" d="M92 170 Q92 142 76 130"/>
  <text x="100" y="146" font-size="17">angle</text>
  <text x="12" y="218" font-size="18">cosine = how much they agree</text>
  <text x="12" y="242" font-size="16" class="soft">1 same way · 0 unrelated · -1 opposite</text>
</svg>
</figure>

<predict-q id="i-cos" kind="number" answer="1" tolerance="0.001">

What is the cosine similarity of `[1, 2]` and `[2, 4]`?

<div slot="reveal">

**1.** The second is the first doubled, so they point the same way. Check: the dot product is `1×2 + 2×4 = 10`. The lengths are √5 and √20, and √5 × √20 = √100 = 10. So 10 / 10 = 1.

The score always lies between −1 and 1. **1**: same direction. **0**: a right angle, nothing in common. **−1**: exactly opposite. The name is from geometry (the cosine of the angle between the arrows), but you never need the angle: one multiplication loop and two square roots are enough.

</div>
</predict-q>

### From toy to real

The real model does the same thing with two differences. Each text gets 384 numbers, not 2. And nobody chose what the numbers mean. They came out of training. The model began as a small general-purpose language model. It was then trained further on about a billion pairs of texts that belong together, such as a question and its answer, until such pairs got a high cosine.

<predict-q id="i-real" kind="choice">

In the toy, position 1 meant "money". In the real model, which of the 384 positions says how much a text is about money?

- Position 1, as in the toy
- A fixed position that the model's documentation lists
- <span data-correct>No single one: it is spread over all of them</span>

<div slot="reveal">

**No single one.** Training only asked for the right pairs to end up close, never for readable positions. One number alone tells you nothing. Only comparing two whole lists does.

A model that does this job is an [[embedding model]]. It is a different model from the one you chat with: text goes in, one vector comes out, and it writes nothing. That vector is the text's [[embedding]].

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 176" role="img" aria-label="A common mistake, crossed out: an embedding is the meaning of the text. The right version: an embedding is a position that is useful for comparing texts, learned from data, and only as good as that data.">
  <text x="12" y="34" font-size="22">embedding = the meaning of the text</text>
  <path class="ink no" d="M6 29 L372 22"/>
  <text x="386" y="34" font-size="17" class="soft">no</text>
  <path class="ink" d="M40 48 L40 74 M33 66 L40 76 L47 66"/>
  <text x="12" y="106" font-size="22">a position, useful for comparing texts</text>
  <path class="ink hl" d="M10 116 Q190 124 384 114"/>
  <text x="12" y="142" font-size="18" class="soft">learned from data,</text>
  <text x="12" y="164" font-size="18" class="soft">and only as good as that data</text>
</svg>
</figure>

An engineer's way to hold it: an embedding is a hash function turned inside out. A hash sends similar inputs to unrelated outputs, on purpose. An embedding sends them to nearby outputs, on purpose. The comparison stops at exactness: two hashes are equal or not, while two embeddings are similar *by some amount*. That amount was learned, so it has the blind spots of its training data.

## Code along

Five steps, in plain Python lists. Each cell has a gap marked `____`. Replace it and press **Run**. A check tells you what it saw. Each step's code is carried into the next. Stuck? Press **Hint**.

### Step 1: the dot product

<py-cell id="s1-dot" title="Step 1 · dot">
<script type="text/x-python" data-part="starter">
def dot(a, b):
    # Multiply the numbers in matching positions, then add everything up.
    total = 0
    for i in range(len(a)):
        total += ____
    return total

print(dot([1.0, 0.0], [0.9, 0.1]))     # question · loan
print(dot([3, 4], [4, 3]))
</script>
<script type="text/x-python" data-part="solution">
def dot(a, b):
    # Multiply the numbers in matching positions, then add everything up.
    total = 0
    for i in range(len(a)):
        total += a[i] * b[i]
    return total

print(dot([1.0, 0.0], [0.9, 0.1]))     # question · loan
print(dot([3, 4], [4, 3]))
</script>
<script type="text/x-python" data-part="check">
_got = dot([3, 4], [4, 3])
assert _got != 14, "You returned 14, which is 3 + 4 + 4 + 3. The numbers in matching positions are multiplied, not added: 3*4 + 4*3."
assert _got != 12, "You returned 12. That is only the last product, or only one of them. Each time round the loop, ADD a[i] * b[i] to total."
assert _got == 24, f"dot([3, 4], [4, 3]) should be 3*4 + 4*3 = 24. You returned {_got!r}. Each step adds a[i] * b[i] to total."
assert dot([1, 2, 3], [4, 5, 6]) == 32, f"With three numbers each: 1*4 + 2*5 + 3*6 = 32. You returned {dot([1, 2, 3], [4, 5, 6])!r}. Use the loop position i for both lists."
assert dot([2, -1], [1, 2]) == 0, f"Negative numbers count too: 2*1 + (-1)*2 = 0. You returned {dot([2, -1], [1, 2])!r}."
</script>
<div data-hint>Inside the loop, <code>a[i]</code> and <code>b[i]</code> are the two numbers in the same position.</div>
<div data-hint>Add their product to the running total: <code>total += a[i] * b[i]</code>.</div>
</py-cell>

The first line prints `0.9`, the number you saw worked by hand.

### Step 2: the length

<py-cell id="s2-length" title="Step 2 · length" needs="s1-dot">
<script type="text/x-python" data-part="starter">
import math

def length(a):
    # How long the arrow is: square each number, add them up, take the square root.
    return math.sqrt(____)

print(length([3, 4]))
print(length([0.6, 0.8]))
</script>
<script type="text/x-python" data-part="solution">
import math

def length(a):
    # How long the arrow is: square each number, add them up, take the square root.
    return math.sqrt(dot(a, a))

print(length([3, 4]))
print(length([0.6, 0.8]))
</script>
<script type="text/x-python" data-part="check">
_got = length([3, 4])
assert isinstance(_got, float), f"length should return one number. You returned {_got!r}."
assert abs(_got - 7 ** 0.5) > 1e-9, "You returned about 2.65, the square root of 3 + 4. Square each number first: 3*3 + 4*4 = 25, and the square root of 25 is 5."
assert abs(_got - 12 ** 0.5) > 1e-9, "You returned about 3.46, the square root of 3 * 4. You need each number times ITSELF, added up: 3*3 + 4*4."
assert abs(_got - 5) < 1e-9, f"length([3, 4]) should be 5: the square root of 3*3 + 4*4. You returned {_got!r}."
assert abs(length([1, 2, 2]) - 3) < 1e-9, f"It must work for any number of dimensions. length([1, 2, 2]) should be 3 (the square root of 1 + 4 + 4). You returned {length([1, 2, 2])!r}."
</script>
<div data-hint>The sum of the squares of <code>a</code> is <code>a[0]*a[0] + a[1]*a[1] + …</code>. You already have a function that multiplies matching positions and adds.</div>
<div data-hint><code>dot(a, a)</code> multiplies every number by itself and adds the results.</div>
</py-cell>

The usual name for the length of a vector is its [[norm|vector-length]]. You will see `norm` in every library.

### Step 3: cosine similarity

<py-cell id="s3-cosine" title="Step 3 · cosine" needs="s1-dot,s2-length">
<script type="text/x-python" data-part="starter">
def cosine(a, b):
    # 1 = same direction, 0 = nothing in common, -1 = opposite.
    return ____

print(round(cosine([1, 0], [1, 1]), 3))      # the hand example: about 0.707
print(round(cosine([1, 2], [2, 4]), 3))      # same direction
print(round(cosine([1, 0], [0, 1]), 3))      # a right angle
</script>
<script type="text/x-python" data-part="solution">
def cosine(a, b):
    # 1 = same direction, 0 = nothing in common, -1 = opposite.
    return dot(a, b) / (length(a) * length(b))

print(round(cosine([1, 0], [1, 1]), 3))      # the hand example: about 0.707
print(round(cosine([1, 2], [2, 4]), 3))      # same direction
print(round(cosine([1, 0], [0, 1]), 3))      # a right angle
</script>
<script type="text/x-python" data-part="check">
_one = cosine([1, 0], [1, 1])
assert abs(_one - 2 ** 0.5) > 1e-6, "cosine([1, 0], [1, 1]) came out as 1.414. `dot(a, b) / length(a) * length(b)` divides by the first length and then MULTIPLIES by the second. Put the two lengths in brackets: dot(a, b) / (length(a) * length(b))."
_got = cosine([3, 4], [4, 3])
assert abs(_got - 24) > 1e-9, "You returned 24 for cosine([3, 4], [4, 3]), the plain dot product. Divide it by both lengths: dot(a, b) / (length(a) * length(b))."
assert abs(_got - 4.8) > 1e-9, "You returned 4.8. That is the dot product divided by ONE length. Divide by both: length(a) * length(b)."
assert abs(_got - 2.4) > 1e-9, "You returned 2.4. The two lengths are multiplied together, not added."
assert abs(_got - 0.96) < 1e-9, f"cosine([3, 4], [4, 3]) should be 24 / (5 * 5) = 0.96. You returned {_got!r}."
assert abs(cosine([1, 0], [1, 1]) - 0.7071) < 1e-3, f"cosine([1, 0], [1, 1]) should be about 0.707. You returned {cosine([1, 0], [1, 1])!r}."
assert abs(cosine([1, 0], [-1, 0]) + 1) < 1e-9, f"Opposite arrows should score -1. You returned {cosine([1, 0], [-1, 0])!r}."
</script>
<div data-hint>The formula: the dot product, divided by (the length of <code>a</code> times the length of <code>b</code>).</div>
<div data-hint>Mind the brackets. <code>x / y * z</code> is <code>(x / y) * z</code> in Python.</div>
</py-cell>

### Step 4: the nearest neighbour

The vector with the highest score against a query is its [[nearest neighbour]]. Here are five sentences with **toy** embeddings: three numbers each, made up by hand, meaning `[money, water, feelings]`. They are for reading. No real model labels its numbers.

<py-cell id="s4-nearest" title="Step 4 · nearest" needs="s1-dot,s2-length,s3-cosine" saves="similarity">
<script type="text/x-python" data-part="starter">
# TOY embeddings, made up by hand: [money, water, feelings]
TOY = {
    "The bank approved my loan.":         [0.9, 0.1, 0.0],
    "She asked a lender for money.":      [0.7, 0.0, 0.4],
    "We sat on the bank of the river.":   [0.2, 0.9, 0.1],
    "We had a picnic beside the stream.": [0.0, 0.8, 0.4],
    "I love this movie.":                 [0.0, 0.1, 0.9],
}

def nearest(query_vector, vectors):
    # vectors is a dict: name -> vector. Return the NAME whose vector scores highest.
    best_name = None
    best_score = -2                  # lower than any cosine can be
    for name, v in vectors.items():
        score = ____
        if ____:
            best_name, best_score = name, score
    return best_name

print(nearest([1.0, 0.0, 0.1], TOY))     # a question about borrowing money
print(nearest([0.1, 1.0, 0.2], TOY))     # something about water
</script>
<script type="text/x-python" data-part="solution">
# TOY embeddings, made up by hand: [money, water, feelings]
TOY = {
    "The bank approved my loan.":         [0.9, 0.1, 0.0],
    "She asked a lender for money.":      [0.7, 0.0, 0.4],
    "We sat on the bank of the river.":   [0.2, 0.9, 0.1],
    "We had a picnic beside the stream.": [0.0, 0.8, 0.4],
    "I love this movie.":                 [0.0, 0.1, 0.9],
}

def nearest(query_vector, vectors):
    # vectors is a dict: name -> vector. Return the NAME whose vector scores highest.
    best_name = None
    best_score = -2                  # lower than any cosine can be
    for name, v in vectors.items():
        score = cosine(query_vector, v)
        if score > best_score:
            best_name, best_score = name, score
    return best_name

print(nearest([1.0, 0.0, 0.1], TOY))     # a question about borrowing money
print(nearest([0.1, 1.0, 0.2], TOY))     # something about water
</script>
<script type="text/x-python" data-part="check">
_got = nearest([1.0, 0.0, 0.1], TOY)
assert not isinstance(_got, (int, float)), f"You returned the score {_got!r}. Return the name, best_name."
assert _got is not None, "nearest returned None, so the `if` was never true. A new score should replace the best so far when it is HIGHER: score > best_score."
assert _got != "I love this movie.", "You returned the LEAST similar sentence. Keep a score when it is higher than the best so far: score > best_score."
assert _got == "The bank approved my loan.", f"For a query that is nearly all money, the nearest toy sentence is the loan. You returned {_got!r}."
_t = {"long": [10, 10], "exact": [1, 0]}
assert nearest([1, 0], _t) == "exact", "You picked the LONGEST vector, not the one that points the same way. Score with cosine(query_vector, v), not dot(query_vector, v)."
assert nearest([1, 0], {"a": [-1, 0], "b": [-1, -1]}) == "b", "When every score is negative, the least negative one should still win. Leave best_score starting at -2 and compare with >."
assert nearest([0.1, 1.0, 0.2], TOY) == "We sat on the bank of the river.", f"For a query about water the nearest toy sentence is the river. You returned {nearest([0.1, 1.0, 0.2], TOY)!r}."
</script>
<div data-hint>The score of one stored vector is its cosine similarity with the query: <code>cosine(query_vector, v)</code>.</div>
<div data-hint>Keep it when it beats the best so far: <code>if score > best_score:</code></div>
</py-cell>

One of the checks offers the query `[1, 0]` a long vector `[10, 10]` and an exact one `[1, 0]`. A plain dot product would pick the long one (10 against 1). Cosine picks the one that points the same way (1.0 against 0.707).

### Step 5: search, on the real numbers

Now the same thing on what the model really produced. Python in this page cannot run the embedding model, so its output was copied in for you: `REAL[text]` is the real list of 384 numbers for that text, taken from the model on 25 December 2026.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 250" role="img" aria-label="Search in three stages. Documents are embedded once and stored. The question is embedded with the same model. Then every document is scored, the scores are sorted, and the top few are returned.">
  <text x="12" y="26" font-size="18">documents → embed once → store</text>
  <text x="12" y="48" font-size="15" class="soft">done ahead of time</text>
  <text x="12" y="92" font-size="18">question → embed</text>
  <text x="12" y="116" font-size="18">with the SAME model</text>
  <path class="ink hl" d="M10 124 Q100 131 206 122"/>
  <path class="ink" d="M40 136 L40 158 M33 150 L40 160 L47 150"/>
  <text x="12" y="188" font-size="18">score every document</text>
  <text x="12" y="212" font-size="18">sort, keep the top k</text>
  <text x="12" y="238" font-size="15" class="soft">k = how many results you want</text>
</svg>
</figure>

<catch-up id="python-comprehensions">

In this lesson: `[(cosine(q, REAL[d]), d) for d in docs]` builds one `(score, text)` pair for every document, in one line.

</catch-up>

<py-cell id="s5-search" title="Step 5 · search" needs="s1-dot,s2-length,s3-cosine" uses="real_embeddings">
<script type="text/x-python" data-part="starter">
docs = [
    "How do I reset my password?",
    "We sat on the bank of the river.",
    "The bank approved my loan.",
    "I love this movie.",
    "The weather is lovely today.",
]

def search(query, docs, k=3):
    q = REAL[query]                              # the question's 384 numbers
    # One (score, text) pair per document. d is a text. REAL[d] is its 384 numbers.
    scored = [(____, d) for d in docs]
    scored.sort(reverse=True)                    # highest score first
    return ____                                  # only the top k

v = REAL["The bank approved my loan."]
print(len(v), "numbers. The first four:", v[:4])
for score, text in search("Where can I borrow money?", docs):
    print(f"{score:.2f}", text)
</script>
<script type="text/x-python" data-part="solution">
docs = [
    "How do I reset my password?",
    "We sat on the bank of the river.",
    "The bank approved my loan.",
    "I love this movie.",
    "The weather is lovely today.",
]

def search(query, docs, k=3):
    q = REAL[query]                              # the question's 384 numbers
    # One (score, text) pair per document. d is a text. REAL[d] is its 384 numbers.
    scored = [(cosine(q, REAL[d]), d) for d in docs]
    scored.sort(reverse=True)                    # highest score first
    return scored[:k]                            # only the top k

v = REAL["The bank approved my loan."]
print(len(v), "numbers. The first four:", v[:4])
for score, text in search("Where can I borrow money?", docs):
    print(f"{score:.2f}", text)
</script>
<script type="text/x-python" data-part="check">
_got = search("Where can I borrow money?", docs)
assert isinstance(_got, list), f"search should return a list of (score, text) pairs. You returned {type(_got).__name__}."
assert len(_got) != 5, "You returned all 5 documents. Cut the sorted list to the top k: scored[:k]."
assert len(_got) == 3, f"With k=3, search should return 3 pairs. You returned {len(_got)}."
assert isinstance(_got[0], tuple) and len(_got[0]) == 2 and isinstance(_got[0][0], float), f"Each item should be a (score, text) pair with a number first. Your first item is {_got[0]!r}. The score of document d is cosine(q, REAL[d])."
assert _got[0][1] == "The bank approved my loan.", f"The top result for a question about borrowing money should be the loan sentence. Yours was {_got[0][1]!r}. Score each document against q, the QUESTION's vector."
assert abs(_got[0][0] - 0.452) < 0.01, f"The top score should be about 0.45. Yours was {_got[0][0]!r}. Did you compare q with REAL[d]?"
assert len(search("Where can I borrow money?", docs, k=1)) == 1, "With k=1 only one result should come back. Use the k that was passed in, not the number 3."
assert search("We had a picnic beside the stream.", docs, k=1)[0][1] == "We sat on the bank of the river.", "A sentence about a picnic by a stream should find the river sentence first."
</script>
<div data-hint>The score of one document <code>d</code> is the cosine between the question's vector and that document's vector: <code>cosine(q, REAL[d])</code>.</div>
<div data-hint>A <code>TypeError</code>? <code>d</code> is the text and <code>REAL[d]</code> is its list of 384 numbers. <code>cosine</code> needs two lists of numbers, so pass it <code>REAL[d]</code>, not <code>d</code>. And the first item of each pair must be one number, the score, not the list itself.</div>
<div data-hint>The list is already sorted, best first. A slice takes the first k: <code>scored[:k]</code>.</div>
</py-cell>

The question shares no word with the winner: `borrow money` found `approved my loan`, at about 0.45. And 0.45 is not a "high" score in any absolute sense. It is only the highest one here.

You now have every piece of a search by meaning: `dot`, `length`, `cosine`, `nearest`, `search`.

Two things are built on this number. One is search over your own documents, and RAG (retrieval-augmented generation: find the relevant text first, then hand it to a chat model with the question): [module 9](#/l/9-rag/semantic-search). The other is inside every language model, where each [[token]] (a piece of text, roughly a word or part of one) is first turned into a vector of this kind: [module 2](#/l/2-language-models/embeddings-from-scratch). This lesson teaches neither, only the number both depend on. Next you break it.

## Break it

<break-it id="b1">

**Experiment 1: say the opposite.** Take `I love this movie.` and its negation, `I do not love this movie.` A person would call these opposites.

<predict-q id="b1-p" kind="choice">

What will the real model score this pair?

- About −0.7: opposite meaning, opposite direction
- About 0: nothing in common
- <span data-correct>About 0.7: close together</span>

</predict-q>

<py-cell id="b1-cell" needs="s1-dot,s2-length,s3-cosine" uses="real_embeddings">
<script type="text/x-python" data-part="starter">
a = "I love this movie."
for b in ["I do not love this movie.",
          "I hate this movie.",
          "This film is wonderful.",
          "The weather is lovely today."]:
    print(f"{cosine(REAL[a], REAL[b]):.2f}", "|", a, "|", b)
</script>
</py-cell>

<div slot="why">

**About 0.70.** The negation is nearly as close as `This film is wonderful.` (0.72), which says the same thing in other words. `I hate this movie.` is at 0.73. The unrelated weather sentence is at 0.16.

The first three pairs are all one person's opinion of one movie, and that is what the numbers capture. The model was trained to pull together texts that belong together, and nothing in that training said a sentence and its negation should be far apart. **Similar does not mean "agrees". It means "about the same thing, as the training data defined it".** Nothing here comes near −1.

In real code: a cache keyed on similarity will serve the answer for `cancel my order` to someone who typed `do not cancel my order`. Embeddings find the neighbourhood. Deciding whether two texts agree needs a model that reads both.

</div>
</break-it>

<break-it id="b3">

**Experiment 2: two different models.** Last year you embedded all your documents with model A and stored the vectors. Today the search box moves to a newer model B, which also gives 384 numbers. Nobody embeds the documents again.

We fake model B, to avoid a second download: it is model A with its 384 numbers in the opposite order. Nothing is lost. Inside B, every pair of texts has exactly the same cosine as inside A. It is the same knowledge in a different coordinate system, which is what a different model is at best.

<predict-q id="b3-p" kind="choice">

A user searches for `I can't sign in to the account.` The question goes through model B and is compared with the stored model A vectors. What happens?

- An error: the vectors do not match
- It still finds the password document, with a lower score
- <span data-correct>No error, and the results are meaningless</span>

</predict-q>

<py-cell id="b3-cell" needs="s1-dot,s2-length,s3-cosine" uses="real_embeddings">
<script type="text/x-python" data-part="starter">
docs = ["How do I reset my password?", "We sat on the bank of the river.",
        "The bank approved my loan.", "I love this movie.", "The weather is lovely today."]

def model_b(v):
    return v[::-1]            # a pretend second model: the same numbers, in the opposite order

A = {d: REAL[d] for d in docs}               # the documents, embedded with model A last year
B = {d: model_b(REAL[d]) for d in docs}      # the same documents, embedded with model B

question = model_b(REAL["I can't sign in to the account."])   # today's question, through model B

store = A        # Second run: change A to B, so that documents and question use the same model.
for score, d in sorted([(cosine(question, store[d]), d) for d in docs], reverse=True):
    print(f"{score:.2f}", d)
</script>
</py-cell>

<div slot="why">

**No error. The top result is `The weather is lovely today.` at about 0.04.** Every score is near zero, and the password document, the right answer, is fourth of the five. The lists have the same length, so the arithmetic runs and returns noise.

Now change `store = A` to `store = B` and run again. The password document is back on top at about 0.50, exactly what model A gives on its own vectors.

**A vector means nothing by itself. It only means something next to other vectors from the same model.** With a different count of numbers you would at least get an error. With the same count you get this.

It is the bug of reading a file with the wrong schema: every field parses and every value is wrong. Store the model's name and version next to every vector, as you would a schema version. Changing the model means embedding every document again.

</div>
</break-it>

There is a third way to break it: text in a language the model was never trained on. It is the first section of Go deeper, and the **Add two Hindi sentences** button in the map at the top shows the result.

## In real models

The toy and the real thing differ in size, not in kind. What lasts:

- **Embedding models are separate from chat models.** You send text to a different model, and it returns a vector and no words. Anthropic's documentation says: "Anthropic does not offer its own embedding model", and points to another company's. <claim-tag kind="documented"></claim-tag>
- **Each model has a fixed number of dimensions.** 384 for the small model here. The hosted models in the box below give between 1,024 and 3,072 by default. More dimensions can carry finer distinctions, and they cost more to store and compare.
- **Use the same model for documents and for questions.** You saw why in Experiment 2. Google says it of its own two models: their embedding spaces "are **incompatible**. This means you cannot directly compare embeddings generated by one model with embeddings generated by the other", and to upgrade "you must re-embed all of your existing data". <claim-tag kind="documented"></claim-tag>
- **Vectors usually come back with length 1, so the dot product is the cosine.** OpenAI: "OpenAI embeddings have unit length, so you can compute cosine similarity with a dot product." Anthropic's guide says the same of Voyage's: they "are normalized to length 1". <claim-tag kind="documented"></claim-tag> The model on this page is run the same way.
- **One text gets one vector, whatever its length.** A model reads only so many tokens. Many models, including the one on this page, average what they read, so a long document becomes a blur of all its topics. Real systems cut documents into pieces and embed each piece. Go deeper measures the blur, and [Chunking](#/l/9-rag/chunking) in module 9 is about the cutting.
- **A score is only a rank.** OpenAI's guide: "Neither score tells you the probability that a result is relevant. Choose a cutoff using labeled queries from your application, including queries with no relevant results." <claim-tag kind="documented"></claim-tag>

Test the fourth point on your own code from step 5.

<predict-q id="c-unit" kind="choice">

Every vector in `REAL` has length 1. Suppose you replace `cosine(q, REAL[d])` with the cheaper `dot(q, REAL[d])`. What happens to the results?

- The order changes
- The order stays, but the scores change
- <span data-correct>Nothing changes: same order, same scores</span>

<div slot="reveal">

**Nothing changes.** Cosine is the dot product divided by the two lengths. Both lengths are 1, and dividing by 1 × 1 does nothing. Try it in the step 5 cell.

This is why embedding models usually hand back vectors of length 1: the square roots are paid once, when the text is embedded, and every search after that is a plain dot product.

</div>
</predict-q>

<right-now checked="2026-12-25">

Prices are for one million tokens of input text. Embedding has no output tokens to pay for.

| Provider | Model | Numbers per text (default) | Price per 1M tokens |
|---|---|---|---|
| OpenAI | `text-embedding-3-small` | 1,536 | $0.02 |
| OpenAI | `text-embedding-3-large` | 3,072 | $0.13 |
| Google | `gemini-embedding-2` (text, images, audio, video) | 3,072 | $0.20 for text |
| Google | `gemini-embedding-001` (text only; Google lists 14 May 2028 as its shutdown date, with `gemini-embedding-2` as the replacement) | 3,072 | $0.15 |
| Voyage AI | `voyage-4-large` | 1,024 | $0.12 |
| Voyage AI | `voyage-4` | 1,024 | $0.06 |
| Voyage AI | `voyage-4-lite` | 1,024 | $0.02 |
| Cohere | `embed-v5.0-pro` | 2,048 | $0.12 |
| Cohere | `embed-v5.0-fast` | 2,048 | $0.08 |

All rows are from the vendors' own pages. <claim-tag kind="documented"></claim-tag>

- **Anthropic** sells no embedding model. Its documentation describes Voyage AI's models, and adds that "you should assess a variety of embeddings vendors". <claim-tag kind="documented"></claim-tag>
- **Voyage** gives every account its first 200 million tokens free on the three models above. **Google** has a free tier for both of its models.
- **Input limits** differ widely: 2,048 tokens for `gemini-embedding-001`, 8,192 for `gemini-embedding-2` and for both OpenAI models, 32,000 for Voyage 4, and "128k" for Cohere Embed 5. <claim-tag kind="documented"></claim-tag>
- **Every vendor here lets you ask for a shorter vector** than the default, to save storage. Voyage and Cohere both list 256 and 512 among their sizes, Google recommends 768 or 1,536, and OpenAI's own example shortens to 256. Go deeper explains how that can work.
- **The exception to "never mix models"** is a family that its vendor declares compatible. Cohere says its two Embed 5 models "share an embedding space, so a corpus indexed with one model can be queried with the other". Voyage says: "All embeddings created with the 4 series are compatible with each other." <claim-tag kind="documented"></claim-tag> That holds only where a vendor says so in writing.

**Open models.** The public scoreboard is the MTEB leaderboard (Massive Text Embedding Benchmark). Its English v2 board lists 208 models over 41 tasks. Sorted the way the page sorts by default, the top entries are `jcorners/ingot-8b-r3` (7.6 billion parameters) and `infgrad/Jasper-Token-Compression-600M` (607 million). On the multilingual board, the top models in the two largest size groups are `harrier-oss-v1-27b` and `Qwen3-Embedding-4B`.

**The model on this page**, `all-MiniLM-L6-v2`, is 141st of those 208, with 23 million parameters. Its retrieval score is 42.92; the top model's is 70.00. It is here because it is 29 MB and runs in a browser tab, not because it is good. Its model card says: 384 dimensions, English, fine-tuned on 1,170,060,424 pairs of texts.

Sources: [Anthropic: embeddings](https://platform.claude.com/docs/en/build-with-claude/embeddings) · [Voyage pricing](https://docs.voyageai.com/docs/pricing) · [Voyage embeddings](https://docs.voyageai.com/docs/embeddings) · [OpenAI: embeddings guide](https://developers.openai.com/api/docs/guides/embeddings) · [OpenAI pricing](https://developers.openai.com/api/docs/pricing) · [Gemini embeddings](https://aistudio.google.com/docs/embeddings) · [Gemini pricing](https://aistudio.google.com/docs/pricing) · [Gemini deprecations](https://aistudio.google.com/docs/deprecations) · [Cohere Embed models](https://docs.cohere.com/docs/cohere-embed) · [Cohere pricing](https://cohere.com/pricing) · [MTEB English v2](https://mteb-leaderboard.hf.space/benchmark/MTEB-eng-v2) · [MTEB leaderboard](https://huggingface.co/spaces/mteb/leaderboard) · [all-MiniLM-L6-v2 model card](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2)

</right-now>

How to choose between these on your own data is a lesson of its own: [Choosing an embedding model](#/l/9-rag/choosing-an-embedding-model).

Two teams, two opposite choices. Read the problem in the first card and decide what you would do before you open the answer.

<wild-card id="yelp-support-vectorstore" ask></wild-card>

<wild-card id="swiggy-small-embedding-models"></wild-card>

**What to do with this as an engineer**

1. Store the model name and version with every vector. Treat a model change as a migration: every document is embedded again.
2. Look at real scores before choosing a cutoff. Print the scores of ten pairs you know are related and ten you know are not, with your model and your text.
3. Check the model card for your users' languages and your kind of text before you trust a number.
4. Do not use similarity to decide whether two texts agree. Use it to find candidates, then let a stronger model read them.
5. Embed pieces of documents, not whole documents. Start with pieces about the size of a paragraph.

## Go deeper

### A language the model was not trained on

The Hindi sentence `मुझे यह फ़िल्म बहुत पसंद है।` means "I like this film a lot." The model's own description lists one language: English.

<predict-q id="d-hindi-p" kind="choice">

Which sentence will the model put closest to that Hindi sentence?

- `I like this film a lot.` (its translation)
- `The weather is very nice today.` (unrelated, in English)
- <span data-correct>`आज मौसम बहुत अच्छा है।` (Hindi for "The weather is very nice today": unrelated)</span>

<div slot="reveal">

**The unrelated Hindi sentence.** Run the cell to see by how much.

</div>
</predict-q>

<py-cell id="d0-hindi" title="A Hindi sentence against four others" needs="s1-dot,s2-length,s3-cosine" uses="real_embeddings">
<script type="text/x-python" data-part="starter">
hindi_film    = "मुझे यह फ़िल्म बहुत पसंद है।"      # "I like this film a lot."
hindi_weather = "आज मौसम बहुत अच्छा है।"           # "The weather is very nice today."

pairs = [
    (hindi_film, "I like this film a lot."),            # its own translation
    (hindi_film, "The weather is very nice today."),    # unrelated, in English
    (hindi_film, hindi_weather),                        # unrelated, in Hindi
    ("I like this film a lot.", "I love this movie."),  # English with English, for scale
]
for a, b in pairs:
    print(f"{cosine(REAL[a], REAL[b]):.2f}", "|", a, "|", b)
</script>
</py-cell>

The unrelated Hindi sentence scores about 0.86. The translation scores about 0.05, no better than a stranger. The two Hindi sentences share nothing but their language, and they score higher than any two of the ten English sentences in the map at the top, where the best pair gets about 0.72.

The cause is the step before the model. Text is first cut into pieces called tokens, and this model's tokenizer has no pieces for Hindi words. It turned the film sentence into `[UNK] य ##ह [UNK] ब ##ह ##त प ##स ##द ह ।`: `[UNK]` means "unknown word", and the rest are single consonants with their vowel signs stripped. Every Hindi sentence becomes the same kind of rubble, so they all land in one small region. There was no error and no warning. Press **Add two Hindi sentences** in the map at the top to see the two points sit together, far from everything else.

**Before you trust a score, check that the model was trained on text like yours.** Its description page, the model card, says what it was trained on. One open model that also gives 384 numbers, and whose card lists Hindi among 49 language codes, is `paraphrase-multilingual-MiniLM-L12-v2` (we did not run it here).

### Long text against short text

A model returns one vector per text, however long the text is. So what happens to one useful sentence inside a longer note?

<predict-q id="d-long-p" kind="choice">

The question is `How do I reset my password?`. Document 1 is the single sentence `I forgot my login details.` Document 2 is that same sentence with four unrelated sentences around it. Which scores higher against the question?

- <span data-correct>Document 1, the short one</span>
- Document 2: it contains everything document 1 does, and more
- The same: the useful sentence is in both

<div slot="reveal">

**Document 1.** Run the cell to see how fast the score falls as sentences are added.

</div>
</predict-q>

<py-cell id="d1-long" title="One useful sentence, diluted" needs="s1-dot,s2-length,s3-cosine" uses="real_embeddings">
<script type="text/x-python" data-part="starter">
q = REAL["How do I reset my password?"]
for name, note in [("1 sentence ", NOTE_1), ("2 sentences", NOTE_2), ("3 sentences", NOTE_3), ("5 sentences", NOTE_5)]:
    print(name, f"{cosine(q, REAL[note]):.2f}", "|", note)
</script>
</py-cell>

About 0.52, then 0.30, 0.16 and 0.09. The useful sentence is in all four. By five sentences its score has sunk to the level of an unrelated text.

This model makes one vector for each token (a token is a piece of text, roughly a word or part of one) and then **averages** them. This step is called [[mean pooling]]. One sentence about logins among five is one fifth of the average. Yelp's engineers describe the same effect in their own system: embedding large texts "can dilute the information signal", so that a short query compared against "an entire 500-word article on account management (which only mentions “reset password” once)" gets a poor score.

There is also a hard limit. This model's card says: "By default, input text longer than 256 word pieces is truncated." In this page's browser setup the cut measured at 512 tokens: a sentence placed after that point changed nothing in the vector. Text past the limit is not diluted. It is not read at all, and nothing tells you.

Both facts lead to the same practice. Cut documents into pieces, embed each piece, and search the pieces.

### Where the 384 numbers come from

Four stages, each of which a later module opens up.

1. **Tokens.** The text is cut into tokens by the model's tokenizer. `How do I reset my password?` becomes `[CLS] how do i reset my password ? [SEP]`: seven pieces, plus two markers the model adds at the ends.
2. **One vector per token.** Each token id picks a row of 384 numbers from a table. These rows are also called embeddings, which is the other meaning of the word: the vector a model stores for one token.
3. **Six layers.** Each layer lets every token's vector take in information from the others, so that `bank` next to `river` ends up different from `bank` next to `loan`. How a layer does this is the subject of module 3.
4. **Pool and normalise.** The token vectors are averaged into one (mean pooling), and the result is scaled to length 1.

The model's own configuration files say the same: a transformer with 6 layers and a hidden size of 384, a pooling module with `pooling_mode_mean_tokens: true`, then a module called `Normalize`. Stage 4 is small enough to write.

<py-cell id="d2-meanpool" title="Exercise · mean pooling" needs="s1-dot,s2-length,s3-cosine">
<script type="text/x-python" data-part="starter">
def mean_pool(token_vectors):
    # token_vectors: one vector per token, all the same size.
    # Return ONE vector: for each position, the average over the tokens.
    n = len(token_vectors)
    size = len(token_vectors[0])
    return [____ for i in range(size)]

# A toy note of 4 tokens: one is about passwords, three are about weather.
tokens = [[1.0, 0.0], [0.0, 1.0], [0.0, 1.0], [0.0, 1.0]]
note = mean_pool(tokens)
print(note)
print(f"{cosine(note, [1.0, 0.0]):.2f}", "against a pure password question")
</script>
<script type="text/x-python" data-part="solution">
def mean_pool(token_vectors):
    # token_vectors: one vector per token, all the same size.
    # Return ONE vector: for each position, the average over the tokens.
    n = len(token_vectors)
    size = len(token_vectors[0])
    return [sum(v[i] for v in token_vectors) / n for i in range(size)]

# A toy note of 4 tokens: one is about passwords, three are about weather.
tokens = [[1.0, 0.0], [0.0, 1.0], [0.0, 1.0], [0.0, 1.0]]
note = mean_pool(tokens)
print(note)
print(f"{cosine(note, [1.0, 0.0]):.2f}", "against a pure password question")
</script>
<script type="text/x-python" data-part="check">
_got = mean_pool([[1.0, 0.0], [0.0, 1.0], [0.0, 1.0], [0.0, 1.0]])
assert isinstance(_got, list) and len(_got) == 2, f"mean_pool should return one vector with as many numbers as each token vector has (2 here). You returned {_got!r}."
assert _got != [1.0, 3.0], "You returned [1.0, 3.0], the sums. Divide each sum by n, the number of tokens."
assert _got == [0.25, 0.75], f"The average of the four token vectors is [0.25, 0.75]. You returned {_got!r}. For position i, add up v[i] over all the token vectors and divide by n."
assert mean_pool([[2, 4, 6]]) == [2, 4, 6], "With a single token, the pooled vector is that token's vector."
</script>
<div data-hint>For one position <code>i</code>, the numbers to average are <code>v[i]</code> for every <code>v</code> in <code>token_vectors</code>.</div>
<div data-hint><code>sum(v[i] for v in token_vectors) / n</code></div>
</py-cell>

`[0.25, 0.75]`, and a cosine of 0.32 against the password direction. One token in four is a quarter of the vector.

### How a model learns to place texts

Nobody writes the 384 numbers. They come out of training. This model's card says it started from a pretrained model (`nreimers/MiniLM-L6-H384-uncased`, a small general-purpose language model) and was then fine-tuned, which means trained further, on pairs of texts. The recipe for that second stage is short enough to follow with a calculator. It is called [[contrastive learning]].

The training data is pairs of texts that belong together: a question and its answer, a title and its article, two questions marked as duplicates. The model card lists the sources and their sizes, from 726,484,430 pairs of Reddit comments and replies down to 73,346 from TriviaQA, 1,170,060,424 in total.

One training step takes a batch of pairs. Every first text is embedded, every second text is embedded, and the cosine is computed for every combination. The card: "we compute the cosine similarity from each possible sentence pairs from the batch. We then apply the cross entropy loss by comparing with true pairs." In plain words: each first text has one true partner in the batch, and every other second text is a wrong answer. The model is nudged so that the true partner scores higher and the wrong ones lower.

Here is that step with three pairs. Row `i` holds the cosines of question `i` with each of the three answers. The true partner is on the diagonal.

<py-cell id="d3-contrastive" title="One contrastive training step, as arithmetic">
<script type="text/x-python" data-part="starter">
import math

sims = [
    [0.60, 0.30, 0.10],     # question 0 with answers 0, 1, 2. Answer 0 is its true partner.
    [0.20, 0.25, 0.10],     # question 1. Its true partner, answer 1, barely leads.
    [0.05, 0.10, 0.80],     # question 2. Its true partner is far ahead.
]
SCALE = 20                  # cosines are multiplied by this before the next step, to sharpen them

total = 0
for i, row in enumerate(sims):
    exps = [math.exp(SCALE * s) for s in row]
    p_true = exps[i] / sum(exps)          # how much of the total goes to the true partner
    loss = -math.log(p_true)              # 0 when p_true is 1; grows as p_true falls
    total += loss
    print(f"question {i}: the true partner gets {p_true:.3f}, loss {loss:.3f}")
print(f"average loss {total / len(sims):.3f}")
</script>
</py-cell>

Questions 0 and 2 already rank their partners far above the rest, so their loss is almost zero and they will hardly be changed. Question 1 gives its partner only 0.705 of the total, so it has by far the largest loss and gets the largest push. Training repeats this on batches of 1,024 pairs, for 100,000 steps, according to the card. (The `exp` and the division are softmax, which you build in [Sampling](#/l/0-start/sampling). The scale of 20 is our choice for this example. How a loss turns into a change in the model's numbers is module 1.)

This explains the surprises so far. The pairs only ever said which texts belong together. Nothing in them said that `love` and `do not love` should be far apart. And the card lists only English. What "similar" means was decided by the pairs in the training set.

**Where the idea came from.** In 2013, word2vec learned one vector per *word* from which words appear near each other. Its paper points to a striking property of such vectors: taking the vector for King, subtracting Man and adding Woman "results in a vector that is closest to the vector representation of the word Queen" ([Mikolov et al., 2013](https://arxiv.org/abs/1301.3781)). That gave one fixed vector per word, with no way to tell the two kinds of `bank` apart. In 2019, Sentence-BERT (Reimers and Gurevych) showed how to get one useful vector per *sentence* from a transformer. The problem it solved was cost. The earlier method needed both sentences fed through the model together: "Finding the most similar pair in a collection of 10,000 sentences requires about 50 million inference computations (~65 hours) with BERT." With one vector per sentence, computed once and compared by cosine, that fell "to about 5 seconds" ([arXiv 1908.10084](https://arxiv.org/abs/1908.10084), EMNLP 2019). The model on this page comes from the library that paper started, and averaging the token vectors was that paper's default too.

Optional viewing: 3Blue1Brown, "Transformers, the tech behind LLMs" (1 April 2024). The chapters [Word embeddings at 12:27](https://www.youtube.com/watch?v=wjZofJX0v4M&t=747s) and [Embeddings beyond words at 18:25](https://www.youtube.com/watch?v=wjZofJX0v4M&t=1105s) draw the directions this lesson computes.

### Cosine, dot product or distance?

Three ways to compare two vectors are in common use: cosine similarity, the dot product, and the straight-line distance between the two points (Euclidean distance: subtract position by position, square, add, take the square root).

For vectors of length 1 they are the same measure in three forms.

Write `d` for the distance between `a` and `b`. Then, in small steps:

1. `d² = (a₁ − b₁)² + (a₂ − b₂)² + …`
2. Expand each bracket: `(a₁ − b₁)² = a₁² − 2·a₁·b₁ + b₁²`.
3. Collect: `d² = (a·a) − 2(a·b) + (b·b)`.
4. `a·a` is the length of `a` squared, which is 1. The same for `b`. And `a·b` is the cosine, because both lengths are 1.
5. So **`d² = 2 − 2 × cosine`**.

A higher cosine always means a smaller distance, so both rank results in the same order. OpenAI's guide gives a matching example: "a cosine similarity of 0.8 corresponds to a squared Euclidean distance of 0.4". Check: 2 − 2 × 0.8 = 0.4.

For vectors that are *not* length 1, the three differ, and cosine is the usual default because it ignores length. Two texts about the same thing should match whether their vectors happen to be long or short.

Write the function that makes any vector length 1, then confirm the claim on numbers.

<py-cell id="d4-normalize" title="Exercise · normalise, then compare three ways" needs="s1-dot,s2-length,s3-cosine">
<script type="text/x-python" data-part="starter">
def normalize(v):
    # The same direction, with length exactly 1.
    size = length(v)
    return [____ for x in v]

a, b = [3, 4], [4, 3]
na, nb = normalize(a), normalize(b)
print(na, round(length(na), 6))

d2 = sum((x - y) ** 2 for x, y in zip(na, nb))      # squared distance between the two points
print(round(cosine(a, b), 4), round(dot(na, nb), 4), round((2 - d2) / 2, 4))
</script>
<script type="text/x-python" data-part="solution">
def normalize(v):
    # The same direction, with length exactly 1.
    size = length(v)
    return [x / size for x in v]

a, b = [3, 4], [4, 3]
na, nb = normalize(a), normalize(b)
print(na, round(length(na), 6))

d2 = sum((x - y) ** 2 for x, y in zip(na, nb))      # squared distance between the two points
print(round(cosine(a, b), 4), round(dot(na, nb), 4), round((2 - d2) / 2, 4))
</script>
<script type="text/x-python" data-part="check">
_n = normalize([3, 4])
assert isinstance(_n, list) and len(_n) == 2, f"normalize should return a vector of the same size. You returned {_n!r}."
assert _n != [15, 20] and _n != [15.0, 20.0], "You multiplied by the length. Divide each number by it: x / size."
assert abs(_n[0] - 0.6) < 1e-9 and abs(_n[1] - 0.8) < 1e-9, f"normalize([3, 4]) should be [0.6, 0.8]: each number divided by the length, 5. You returned {_n!r}."
assert abs(length(normalize([2, 7, 1, 8])) - 1) < 1e-9, "After normalize, the length should be 1 for any vector."
assert abs(dot(normalize([3, 4]), normalize([4, 3])) - cosine([3, 4], [4, 3])) < 1e-9, "The dot product of two normalised vectors should equal the cosine of the originals."
</script>
<div data-hint>Dividing every number by the same amount keeps the direction and changes the length.</div>
<div data-hint><code>x / size</code></div>
</py-cell>

The last line prints the same number three times, `0.96`: cosine of the originals, dot product of the normalised pair, and `(2 − d²) / 2`.

### Fewer numbers: truncation and Matryoshka

Storage and search cost grow with the number of dimensions, so there is steady pressure to use fewer. The obvious trick is to keep the first 64 numbers and throw the rest away. Try it on this lesson's model, which was *not* trained for that.

<py-cell id="d5-truncate" title="Keep only the first n numbers" needs="s1-dot,s2-length,s3-cosine" uses="real_embeddings">
<script type="text/x-python" data-part="starter">
pairs = [
    ("The bank approved my loan.", "She asked a lender for money to buy a house."),   # same meaning
    ("We sat on the bank of the river.", "The bank approved my loan."),               # shared word
    ("How do I reset my password?", "The weather is lovely today."),                  # unrelated
]
print("numbers kept | same meaning | shared word | unrelated")
for n in [384, 128, 64, 16, 8]:
    row = [cosine(REAL[a][:n], REAL[b][:n]) for a, b in pairs]       # cosine re-measures the shorter lists
    print(f"{n:12} | {row[0]:12.2f} | {row[1]:11.2f} | {row[2]:9.2f}")
</script>
</py-cell>

At 128 numbers the picture has started to drift. At 64 the shared-word pair (0.48) has overtaken the same-meaning pair (0.31): the ranking is now wrong. At 8, the unrelated pair reads −0.82. In an ordinary model the information is spread over all positions in no particular order, so any slice is a noisy sample.

**Matryoshka Representation Learning** (Kusupati et al., 2022, named after the nested Russian dolls) trains the model so that the *first* numbers carry the most. The training error is measured on the first 8 numbers, the first 16, the first 32 and so on up to the full size, all at once, so each of those prefixes has to be a usable embedding by itself. The authors report embeddings "up to 14x smaller" for ImageNet-1K classification "at the same level of accuracy" ([arXiv 2205.13147](https://arxiv.org/abs/2205.13147)). Their headline results are on images. The paper also covers a text model, and the idea was then taken up for text embeddings.

All four vendors in the Right now box offer shorter vectors. Google's documentation says its models "are trained using the Matryoshka Representation Learning (MRL) technique". Anthropic's guide to Voyage says those models "generate such Matryoshka embeddings". Cohere lists its output as "Matryoshka embeddings". OpenAI describes "a technique that allows developers to trade-off performance and cost". Its page links those words to the Matryoshka paper without naming it in the text, and reports that its large model "can be shortened to a size of 256 while still outperforming" its older model at 1,536. <claim-tag kind="documented"></claim-tag>

One rule comes with it. A cut vector no longer has length 1, so normalise it again before you take dot products. OpenAI's guide and Anthropic's guide to Voyage both say so. (The cell above avoids the issue by calling `cosine`, which divides the lengths out each time.)

### How the map is drawn, and why it lies

The map in Play has to place points on a flat page so that the distances between them match the real distances as well as possible. No flat picture can match all of them. Ten points with ten different relationships need up to nine independent directions.

The method used is a classic one (principal component analysis, or equally, classical multidimensional scaling):

1. Take the table of cosines between all pairs.
2. Find the one direction along which the points are most spread out. That becomes the horizontal axis.
3. Find the next most spread-out direction at a right angle to the first. That becomes the vertical axis.
4. Drop everything else.

"Dropping everything else" is the lie. For the ten default sentences the two kept directions hold about 48% of the total spread, and the third direction, the one that would separate "river" from "loan", holds another 16% that the page cannot show. That is why the lender sat beside the picnic.

Other map methods exist (you will meet the names t-SNE and UMAP). They bend the picture differently and make tighter-looking clusters. Every one of them distorts. Use a map to get ideas and the scores to check them.

### When similarity misleads

Two effects are worth knowing by name.

**Scores are not spread evenly.** In some models every pair of vectors has a high cosine, related or not, because all the vectors crowd into a narrow cone. Ethayarajh (EMNLP 2019) measured this inside BERT, ELMo and GPT-2: the vectors those models make for words in context "are not isotropic in any layer" ([arXiv 1909.00512](https://arxiv.org/abs/1909.00512)). (Isotropic means spread evenly in all directions. The opposite is called anisotropy.) His paper is about word vectors inside models, not about sentence embedding models, but the practical point carries over: "0.7" has no fixed meaning. With this lesson's model, unrelated sentences sit near 0.05 and paraphrases near 0.5. With another model both numbers move. Always compare a score with what unrelated pairs score under the same model.

**Some points are everyone's neighbour.** In spaces with many dimensions, a few points turn up among the nearest neighbours of far more points than chance would suggest. Radovanović, Nanopoulos and Ivanović named this **hubness** and showed that it "is an inherent property of data distributions in high-dimensional vector space" ([JMLR, 2010](https://jmlr.org/papers/v11/radovanovic10a.html)). The paper is about nearest neighbours in general. Applied to search, and this part is our reading, not the paper's: a hub would be a document that keeps turning up whatever the question. If one text keeps showing up, suspect the geometry before you suspect the users. Short, generic texts ("Thanks!", "See attached.") are the first place to look.

### The arithmetic of storage and search

**Storage.** One number stored as a 32-bit float takes 4 bytes (the size most systems use).

- One vector of 384 numbers: 384 × 4 = 1,536 bytes.
- One million of them: 1,536,000,000 bytes, about **1.5 GB**.
- One million at 3,072 numbers: 12,288,000,000 bytes, about **12.3 GB**. Eight times the dimensions, eight times the memory.

Yelp's support search holds its whole store in "around 8 megabytes" of 1,536-number vectors. If those are 32-bit floats, that is about 1,300 vectors (8,000,000 ÷ 6,144), which fits a few entries for each of about 370 articles. That is our arithmetic, not a number from Yelp.

**Search.** Your `search` scores every document. For one million vectors of 384 numbers that is 384 million multiply-and-adds per question. A Python loop does them one at a time, in the interpreter. NumPy does the whole thing as a single matrix product in compiled code, which is how this is normally written ([Just enough NumPy](#/l/0-start/just-enough-numpy) times a loop against an array):

```python
scores = D @ q                    # D has shape (1_000_000, 384), q has shape (384,)
top = scores.argsort()[::-1][:5]  # positions of the five highest scores
```

For one pair, the three functions you wrote collapse into one line: `a @ b / (np.linalg.norm(a) * np.linalg.norm(b))`. The `@` operator and shapes are covered in that lesson, and module 9 builds this version in [Semantic search with embeddings](#/l/9-rag/semantic-search). Scoring everything is called exact or brute-force search. It is the right first version, and it is exact. When there are too many vectors for that, an index trades a little accuracy for a lot of speed. That starts at [HNSW 1](#/l/9-rag/hnsw-1-the-graph).

**Cost.** Embedding is cheap next to generating. OpenAI's guide assumes about 800 tokens per page. A 500-page handbook is then about 400,000 tokens, which at $0.02 per million is less than one cent.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Search results look random, and no error is raised | Question and documents were embedded by different models, or different versions of one | Store the model name with every vector. Embed one stored text again and compare: the cosine with its stored vector should be 1.0 |
| Scores above 1, or a ranking that favours long documents | Dot product used on vectors that are not length 1 | Print `length(v)` for a few vectors. Normalise, or use cosine |
| `ZeroDivisionError` or `nan` in cosine | An all-zero vector, usually from embedding an empty string | Filter out empty texts before embedding |
| Every text in one language scores high with every other | The model was not trained on that language | Read the model card. Test two unrelated sentences in that language |
| A relevant long document never ranks | Its vector is an average over many topics, or the relevant part is past the input limit | Embed pieces. Count the tokens of your longest document against the model's limit |
| The same short text shows up for many unrelated queries | Possibly a hub: a text whose vector is close to a great many others | Count how often each document appears in the top 5 over a set of test queries |
| A text matches its own negation, or its "not" version | Embeddings measure topic far more than stance | Do not use similarity to test agreement. Re-check candidates with a model that reads both texts |
| Results changed after a library upgrade | Different pooling or normalisation defaults, or a different input limit | Keep a small file of texts with their expected vectors and compare it in a test |
| A cutoff of 0.8 "worked in the demo" and fails in production | Score ranges differ by model and by kind of text | Choose the cutoff from labelled examples of your own, and include questions that have no answer |

### In production

- **Embed once, at write time.** Documents are embedded when they are stored or changed. Only the question is embedded at query time. This is an index, maintained on write and read on query.
- **Skip unchanged text.** Keep a hash of each piece of text beside its vector, and embed again only when the hash changes.
- **A model change is a migration.** Build the new vectors beside the old, switch over once, then delete the old. Mixing the two is Experiment 2.
- **Similarity finds candidates. Something else decides.** A common pattern is to fetch more results than you need by embedding, then re-order them with a slower, more careful model ([Reranking](#/l/9-rag/reranking)), often combined with ordinary keyword search for exact names and codes ([Hybrid search](#/l/9-rag/hybrid-search)).
- **Follow the vendor's instructions for questions and documents.** Some models embed the two differently. Voyage's documentation says to pass an `input_type` of `query` or `document`, which adds a short instruction in front of the text. Leaving it out can lower quality, and raises no error.
- **Vectors are data about your users.** An embedding is not an encryption of the text. Treat stored vectors with the same care as the text they came from.

### Harder exercises

1. Write `top_k(query_vector, vectors, k)` that returns the `k` best names with their scores, without sorting the whole list. (Keep a list of at most `k` items and replace its worst when a better one arrives.) When does this beat sorting?
2. Add a cutoff to `search`: return nothing when the best score is below `min_score`. Using `REAL`, find a value that keeps every correct match in this lesson and rejects `How do I reset my password?` against `The weather is lovely today.` Then explain why that value would be wrong for another model.
3. Using `REAL`, compute the average vector of the three password sentences and of the three movie sentences. Classify `I hate this movie.` by which average it is nearer to. You have built a classifier with no training. What does it get wrong, given Experiment 1?
4. Model B in Experiment 2 reversed the numbers. Write a model C that swaps neighbouring positions (0 with 1, 2 with 3, and so on) and flips the sign of every third number. Show that cosines inside C still equal those inside A, and that A against C is noise. What property do reversing, swapping and sign-flipping share?
5. In the truncation cell, the first 64 numbers gave a wrong ranking. Try the *last* 64, and every sixth number. Are any of them better? What does that tell you about where an ordinary model keeps its information?

### Interview questions

**What is an embedding, in one or two sentences?**
A fixed-length list of numbers that a model produces for a piece of text (or an image, or a token), placed so that inputs the model was trained to treat as similar end up close together. It is a learned position for comparing things, not a stored meaning.

**Why cosine similarity and not Euclidean distance?**
Cosine compares direction and ignores length, so a vector does not score higher just for being long. For vectors normalised to length 1 the two give the same ranking, since the squared distance is 2 − 2 × cosine, and the dot product equals the cosine, which is the cheapest of the three to compute.

**You upgraded your embedding model and search quality collapsed, with no errors. What happened?**
The stored document vectors came from the old model and the questions are now embedded by the new one. Vectors from different models are not comparable, even with the same number of dimensions. Every document has to be embedded again with the new model, and the model version should be stored with the vectors so this cannot happen silently.

**Your semantic cache returned the answer for "enable two-factor login" to a user who asked how to disable it. Why, and what would you change?**
Embeddings capture topic much more than stance, so a sentence and its negation score as near neighbours. Raise the threshold only as a stopgap. The real fix is to confirm a candidate match with something that reads both texts, or to keep embedding caches away from questions where the opposite request is common.

**How much memory do 10 million 1,024-dimension float32 embeddings need, and how could you halve it?**
10,000,000 × 1,024 × 4 bytes = 40.96 GB. Halve it by asking the model for 512 dimensions if it supports shortened (Matryoshka) vectors and normalising again, or by storing 16-bit floats. Both cost some accuracy, which has to be measured on your own queries.

**Why do long documents retrieve badly as single vectors?**
The model produces one vector per input. Many models, including this lesson's, do it by averaging over all the tokens, so a document about many things becomes an average that is close to none of them, and anything past the model's input limit is not read at all. Splitting documents into pieces and embedding each piece keeps each vector about one thing.

**A colleague says a similarity of 0.82 means the documents are 82% similar. What do you say?**
The number is a cosine, not a percentage or a probability. Its useful range depends on the model: in one model unrelated texts score 0.05, in another 0.7. It is good for ranking results from one model against each other. A cutoff has to be chosen from labelled examples.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="0.6">

Without running anything: what is the cosine similarity of `[3, 4]` and `[1, 0]`? Say the three steps.

<div slot="answer">

**0.6.** The dot product is `3×1 + 4×0 = 3`. The lengths are 5 and 1. Then 3 / (5 × 1) = 0.6. Multiply matching positions and add, find both lengths, divide.

</div>
</recall-q>
<recall-q id="r2">

A sentence and its negation ("I love this" and "I do not love this") get a high similarity score from an embedding model. Why, and what does that rule out?

<div slot="answer">

The model was trained to place texts that belong together close to each other, and both sentences are about the same subject in nearly the same words. Similarity measures "about the same thing", not "says the same thing". So a similarity score must not be used to decide whether two texts agree, for example in a cache or in duplicate detection.

</div>
</recall-q>
<recall-q id="r3">

You stored a million document vectors last year. Today you embed questions with a newer model that has the same number of dimensions. What happens, and what is the fix?

<div slot="answer">

No error is raised and the results are noise, because a vector only means something next to other vectors from the same model. The fix is to embed every document again with the new model, and to store the model's name and version with each vector.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="sbert-paper-2019,all-minilm-l6-v2-card,sbert-semantic-search-docs,3b1b-transformers-embeddings,alammar-illustrated-word2vec,boykis-what-are-embeddings,google-mlcc-embeddings,openai-embeddings-guide,anthropic-embeddings-guide,mteb-leaderboard,matryoshka-paper-2022,hf-matryoshka-intro,word2vec-paper-2013"></res-list>
