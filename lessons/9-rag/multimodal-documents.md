---
id: 9-rag/multimodal-documents
title: Better RAG 8: multimodal documents
build: A search over pictures of pages that never reads a letter. Cut each page into patches, give each patch a vector, score with MaxSim, and compare it with OCR and text on the same 14 questions.
minutes: 19
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["vectors", "dot-product"]
widget: multimodal-documents
sources:
  - Faysse et al., ColPali: Efficient Document Retrieval with Vision Language Models | https://arxiv.org/abs/2407.01449 | 2024
  - ColPali repository, README | https://github.com/illuin-tech/colpali | opened 2026-12-26
  - Shorten et al., IRPAPERS | https://arxiv.org/abs/2602.17687 | 2026-02-05
  - Khalighinejad et al., ArXivDoc | https://arxiv.org/abs/2604.18508 | v2, 2026
  - ViDoRe V3 | https://arxiv.org/abs/2601.08620 | v2, 2026-04-21
---

So far every document became text before it was searched. A chart does not survive that step. There is another way: keep the page as a picture, turn the picture into vectors, and compare the question with those. You build that search, run it against the OCR route on the same pages, and find out where each of them fails.

### What runs on this page

- **Nine small pages we made**, from a guide of the invented company Brindle Lockers. Four of them hold a drawing. We also wrote the 14 questions and marked the right page for each.
- **The OCR route is real**: the toy OCR from [the lesson on scans](#/l/9-rag/tables-scans-and-ocr) reads the pixels, and [BM25](#/l/9-rag/keyword-search-bm25) searches the words.
- **The image route uses no model.** A real system has a trained model make the vectors. Ours compares pixels, and we drew by hand what four words look like. The search over the vectors is the real one.
- **We did not run ColPali or any other page-image model.** What this page says about them comes from their papers, and says so.

## Predict

Two pages of the guide have the same title and a small bar chart. On page 2 the bars go up, on page 3 they go down.

```
page 2:  LATE PARCELS NORTH   [bars going up]     JAN TO JUNE
page 3:  LATE PARCELS SOUTH   [bars going down]   JAN TO JUNE
```

<predict-q id="p-chart" kind="choice">

An OCR program reads every letter on both pages correctly. A text search gets the question "Where are late parcels rising?" Which page comes first?

- Page 2
- Page 3
- <span data-correct>Neither. Both get exactly the same score</span>

<div slot="reveal">

**The same score.** Both texts contain LATE and PARCELS, and neither contains a word for "rising". That fact is only in the drawing. OCR did its job perfectly, and the answer was lost before the search began.

A better reranker cannot repair this, because it reads the same text.

</div>
</predict-q>

## Play

The box runs both searches on the same nine pages. Three things to try:

1. Start with the question about rising parcels. See why the text search is tied, and which patch the image search matched to "rising".
2. Choose "When is the depot open?" Now the image search is wrong. Look at page 9 and guess why.
3. Go back to "What does code E11 mean?" and raise the dirt to 8%. What did the OCR read?

<page-search id="pages"></page-search>

The player builds the image score of two pages, one word at a time.

<flow-player flow="maxsim-two-pages" input-from="#pages" title="MaxSim, word by word"></flow-player>

## The idea

There are two routes from a page to a search result.

<figure class="hand-note">
<svg viewBox="0 0 440 190" role="img" aria-label="Route one: page, OCR, text, search. The drawing is lost at OCR. Route two: page, patches, vectors, search. Nobody reads a letter.">
  <text x="12" y="30" font-size="18">text route</text>
  <text x="12" y="62" font-size="18">page</text>
  <path class="ink" d="M56 56 L84 56 M75 49 L86 56 L75 63"/>
  <text x="96" y="62" font-size="18">OCR</text>
  <path class="ink" d="M140 56 L168 56 M159 49 L170 56 L159 63"/>
  <text x="180" y="62" font-size="18">words</text>
  <path class="ink" d="M236 56 L264 56 M255 49 L266 56 L255 63"/>
  <text x="276" y="62" font-size="18">search</text>
  <text x="80" y="86" font-size="15" class="soft">the drawing is lost here</text>
  <text x="12" y="124" font-size="18">image route</text>
  <text x="12" y="156" font-size="18">page</text>
  <path class="ink" d="M56 150 L84 150 M75 143 L86 150 L75 157"/>
  <text x="96" y="156" font-size="18">patches</text>
  <path class="ink" d="M164 150 L192 150 M183 143 L194 150 L183 157"/>
  <text x="204" y="156" font-size="18">vectors</text>
  <path class="ink" d="M270 150 L298 150 M289 143 L300 150 L289 157"/>
  <text x="310" y="156" font-size="18">search</text>
  <path class="ink hl" d="M94 164 Q180 171 268 163"/>
  <text x="96" y="182" font-size="15" class="soft">no letter is ever read</text>
</svg>
</figure>

In the image route the page is cut into a grid of small squares or rectangles, called **[[patches|image-patch]]**. Ours are 48 by 8 pixels, 24 to a page. Each patch becomes a vector.

<catch-up id="vectors">

In this lesson: a patch has 48 × 8 = 384 pixels, so its vector has 384 numbers.

</catch-up>

The question becomes vectors too, one for each word. Then comes the score. Every word looks for the patch that suits it best, and the page gets the sum of these best scores. This is **[[MaxSim|maxsim]]**: the *max*imum *sim*ilarity for each word, added up.

<catch-up id="dot-product">

In this lesson: every vector has length 1, so the dot product is at most 1. It is 1 when the word looks exactly like the patch.

</catch-up>

For the question about rising parcels, small words left out:

| | "late" | "parcels" | "rising" | Sum |
|---|---|---|---|---|
| Page 2, bars go up | 1.00 | 1.00 | 0.57 | **2.57** |
| Page 3, bars go down | 1.00 | 1.00 | 0.25 | 2.25 |

<predict-q id="p-sum" kind="number" answer="2.18" accept="2.18" tolerance="0.001">

Page 1 lists fees for late parcels. Its best scores are 1.00, 1.00 and 0.18. What is its MaxSim?

<div slot="reveal">

**2.18**, third place. All three pages contain the two easy words. Only the third word separates them.

</div>
</predict-q>

How can a word be close to a drawing? In our toy, because we added the two pictures: the vector of "rising" is the printed word RISING plus a sketch of rising bars. In a real system a model learned such links from many pairs of questions and pages. That model is the expensive and interesting part, and our version is only a stand-in for it.

This kind of search is called **[[late interaction|late-interaction]]**. Question and page are encoded separately, so pages can be prepared in advance, as in [semantic search](#/l/9-rag/semantic-search). They meet late, at the score, but piece by piece. A [cross-encoder](#/l/9-rag/reranking) lets them meet inside the model, which is slower because nothing can be prepared.

## Code along

Three steps. Replace each `____` and press **Run**.

### Step 1: a patch becomes a vector

If we compared raw pixels, two patches of empty paper would look like a perfect match. So first take the average off every pixel. Empty paper then becomes a vector of zeros, which matches nothing. Then divide by the length, so that a bold word does not win just by having more ink.

<py-cell id="s1-encode" title="Step 1 · pixels to a vector" uses="scan_table,bm25,page_pictures">
<script type="text/x-python" data-part="starter">
import math

def encode(pixels):
    mean = sum(pixels) / len(pixels)
    v = [____ for p in pixels]                 # each pixel, without the average
    size = math.sqrt(sum(x * x for x in v))
    return [x / size for x in v] if size else v          # empty paper stays all zeros

page = page_picture("p2")
show([row[:96] for row in page[:16]])          # the left half of its first two lines
patches = [encode(p) for p in cut(page)]
print(len(patches), "patches, each a vector of", len(patches[0]), "numbers")
print("the first patches:            LATE  PARCELS NORTH empty chart")
for word in ("late", "rising", "lorry"):
    print(f"{word:28}", " ".join(f"{dot(encode_word(word), p):6.2f}" for p in patches[:5]))
</script>
<script type="text/x-python" data-part="solution">
import math

def encode(pixels):
    mean = sum(pixels) / len(pixels)
    v = [p - mean for p in pixels]             # each pixel, without the average
    size = math.sqrt(sum(x * x for x in v))
    return [x / size for x in v] if size else v          # empty paper stays all zeros

page = page_picture("p2")
show([row[:96] for row in page[:16]])          # the left half of its first two lines
patches = [encode(p) for p in cut(page)]
print(len(patches), "patches, each a vector of", len(patches[0]), "numbers")
print("the first patches:            LATE  PARCELS NORTH empty chart")
for word in ("late", "rising", "lorry"):
    print(f"{word:28}", " ".join(f"{dot(encode_word(word), p):6.2f}" for p in patches[:5]))
</script>
<script type="text/x-python" data-part="check">
_e = encode([1, 1, 0, 0])
assert encode([0, 0, 0, 0]) == [0, 0, 0, 0], f"Empty paper must become zeros. Yours became {encode([0, 0, 0, 0])}."
assert encode([1, 1, 1, 1]) == [0, 0, 0, 0], f"A patch that is all ink has no shape, so it becomes zeros too. Yours became {encode([1, 1, 1, 1])}. Take the average off: p - mean."
assert _e[0] > 0 and _e[2] < 0, f"Ink should be above zero and paper below. Yours for [1, 1, 0, 0] is {_e}. It is p - mean, not mean - p."
assert abs(sum(x * x for x in _e) - 1) < 1e-9, "The vector should have length 1. Keep the last line as it was given."
</script>
<div data-hint>Subtract the average from the pixel.</div>
<div data-hint><code>p - mean</code></div>
</py-cell>

"late" finds the printed word with 1.00. "rising" gets 0.57 from the chart: our sketch has bars of slightly different heights, and half of the vector is the printed word. "lorry" finds nothing that stands out, and still gets 0.59 from NORTH, a word with letters in the same places. Remember that number for Break it.

### Step 2: MaxSim

<py-cell id="s2-maxsim" title="Step 2 · the best patch for each word" uses="scan_table,bm25,page_pictures" needs="s1-encode">
<script type="text/x-python" data-part="starter">
def maxsim(question_vectors, page_vectors):
    total = 0
    for q in question_vectors:
        best = ____                            # this word against every patch: keep the best score
        total += best
    return total

question = "Where are late parcels rising?"
pages = scan_all()
print("words:", question_words(question))
print("images:", [(name, round(score, 2)) for name, score in search_images(question, image_index(pages), maxsim)[:3]])
print("text:  ", [(name, round(score, 2)) for name, score in search_text(question, text_index(pages))[:3]])
print("\nwhat the OCR read on page 2:\n" + ocr(pages["p2"]).strip())
</script>
<script type="text/x-python" data-part="solution">
def maxsim(question_vectors, page_vectors):
    total = 0
    for q in question_vectors:
        best = max(dot(q, p) for p in page_vectors)      # this word against every patch: keep the best score
        total += best
    return total

question = "Where are late parcels rising?"
pages = scan_all()
print("words:", question_words(question))
print("images:", [(name, round(score, 2)) for name, score in search_images(question, image_index(pages), maxsim)[:3]])
print("text:  ", [(name, round(score, 2)) for name, score in search_text(question, text_index(pages))[:3]])
print("\nwhat the OCR read on page 2:\n" + ocr(pages["p2"]).strip())
</script>
<script type="text/x-python" data-part="check">
_q, _p = [[1, 0], [0, 1]], [[0.9, 0.1], [0.2, 0.7], [0.5, 0.5]]
_m = maxsim(_q, _p)
assert abs(_m - 2.9) > 1e-9, "2.9 is the sum over ALL patches. Each word keeps only its best one: max, not sum."
assert abs(_m - 0.9) > 1e-9, "0.9 is the best of a single word. Add up one best score for each word."
assert abs(_m - 1.6) < 1e-9, f"The first word's best is 0.9 and the second's is 0.7, so 1.6. Yours gives {_m}."
</script>
<div data-hint><code>dot(q, p)</code> is the score of one word and one patch. You want the largest over all <code>p</code> in the page.</div>
<div data-hint><code>max(dot(q, p) for p in page_vectors)</code></div>
</py-cell>

The images put page 2 first, 2.57 against 2.25. The text gives pages 2 and 3 the same 0.99. Look at the last lines: where the chart stands, the OCR read `.61HE`. It takes the closest letter for every box, because it knows nothing else.

### Step 3: the same questions, both ways

One question proves nothing. Run all 14, on clean pages and on pages where 8% of the pixels are flipped. A question counts when the right page is first, with no tie. You fill in what matters most: not who wins, but **which** questions each way loses.

<py-cell id="s3-compare" title="Step 3 · who misses what" uses="scan_table,bm25,page_pictures" needs="s1-encode,s2-maxsim">
<script type="text/x-python" data-part="starter">
ALL = {qid for qid, question, page in QUESTIONS}

def compare(text_hits, image_hits):
    """Three sets of question ids."""
    text, image = set(text_hits), set(image_hits)
    return {"only text": ____, "only images": ____, "neither": ____}

for speckle in (0, 0.08):
    pages = scan_all(speckle)
    texts, images = text_index(pages), image_index(pages)
    t = first_hits(lambda q: search_text(q, texts))
    i = first_hits(lambda q: search_images(q, images, maxsim))
    print(f"dirt {speckle:.0%}: text {len(t)} of 14, images {len(i)} of 14")
    for name, ids in compare(t, i).items():
        print(f"   {name:12}", sorted(ids))
</script>
<script type="text/x-python" data-part="solution">
ALL = {qid for qid, question, page in QUESTIONS}

def compare(text_hits, image_hits):
    """Three sets of question ids."""
    text, image = set(text_hits), set(image_hits)
    return {"only text": text - image, "only images": image - text, "neither": ALL - text - image}

for speckle in (0, 0.08):
    pages = scan_all(speckle)
    texts, images = text_index(pages), image_index(pages)
    t = first_hits(lambda q: search_text(q, texts))
    i = first_hits(lambda q: search_images(q, images, maxsim))
    print(f"dirt {speckle:.0%}: text {len(t)} of 14, images {len(i)} of 14")
    for name, ids in compare(t, i).items():
        print(f"   {name:12}", sorted(ids))
</script>
<script type="text/x-python" data-part="check">
_c = compare(["q1", "q2"], ["q2", "q3"])
assert set(_c["only text"]) == {"q1"}, f"Text found q1 and q2, images found q2 and q3. Only text: q1. Yours: {_c['only text']}. In sets, text - image is what is in text and not in image."
assert set(_c["only images"]) == {"q3"}, f"Only images: q3. Yours: {_c['only images']}."
assert set(_c["neither"]) == ALL - {"q1", "q2", "q3"}, f"Neither: every question except q1, q2 and q3. Yours has {len(_c['neither'])}, and 11 are expected. Start from ALL."
</script>
<div data-hint>Sets can be subtracted: <code>a - b</code> is everything in <code>a</code> that is not in <code>b</code>.</div>
<div data-hint><code>text - image</code>, <code>image - text</code>, <code>ALL - text - image</code></div>
</py-cell>

On clean pages it is 11 against 12. Nearly a draw, and yet the two lists of misses have nothing in common:

- **Text loses q3, q4 and q12.** The answer is in a drawing: rising bars, falling bars, a lorry.
- **Images lose q13 and q14.** Both are about page 9, which is running text. Its words do not start at the edge of a patch, so our pixel encoder does not recognise them. The OCR reads letter by letter and does not care.

With 8% dirt the counts stay at 11 and 12. Text now also loses q10, because it read the code `E11` as `EI1`. It gains q4 by luck: the dirt made page 2 look one word longer, and BM25 prefers the shorter page.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="Text misses 3 questions, images miss 2, none in common. So use both.">
  <text x="12" y="32" font-size="19">text misses: 3</text>
  <text x="30" y="56" font-size="15" class="soft">facts in drawings</text>
  <text x="12" y="92" font-size="19">images miss: 2</text>
  <text x="30" y="116" font-size="15" class="soft">words off the grid (our toy)</text>
  <text x="12" y="152" font-size="19">in common: 0</text>
  <path class="ink hl" d="M10 160 Q70 167 130 159"/>
  <text x="12" y="182" font-size="15" class="soft">that is the case for both</text>
</svg>
</figure>

Do not carry the 12 to 11 into a meeting. We chose the pages, the questions and the sketches. What carries over is the method: compare the misses, not only the totals.

## Break it

<break-it id="b1">

**Experiment 1: one vector for each page.** 24 vectors for each page is a lot. Most vector indexes expect one. Take the average of the 24, and do the same for the question.

<predict-q id="b1-p" kind="choice">

On clean pages this finds 11 of 14. How many on pages with 8% dirt?

- About the same, 10 or 11
- About half, 6 or 7
- <span data-correct>Almost none, 2 or 3</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the average page" uses="scan_table,bm25,page_pictures">
<script type="text/x-python" data-part="starter">
def average(vectors):
    mean = [sum(column) / len(vectors) for column in zip(*vectors)]
    size = math.sqrt(dot(mean, mean))
    return [x / size for x in mean]

def one_vector(question_vectors, page_vectors):
    return dot(average(question_vectors), average(page_vectors))

for speckle in (0, 0.08):
    images = image_index(scan_all(speckle))
    many = first_hits(lambda q: search_images(q, images, maxsim))
    one = first_hits(lambda q: search_images(q, images, one_vector))
    print(f"dirt {speckle:.0%}: MaxSim {len(many)}, one vector {len(one)}")
</script>
</py-cell>

<div slot="why">

**2 of 14**, down from 11 on the clean pages. In the average, every patch counts the same, and most patches of a page are empty paper. On a clean page they are zeros and do no harm. With dirt, each empty patch adds noise, and the one patch that matters is one part in 24. MaxSim lets each word ignore the 23 others.

The ColPali authors made the same comparison with trained models. Their version with one averaged vector scored 58.8 on their benchmark and the one with a vector for each patch 81.3, where 100 is a perfect ranking. That fall is much smaller than ours. A trained model learns which patches matter, and ours cannot.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a code that does not exist.** The guide explains the codes E17 and E11. A customer asks about E19, which is on no page.

<predict-q id="b2-p" kind="choice">

"What does code E19 mean?" has two words left: "code" and "e19". The best possible score is 2. What does the image search give its first page?

- 0, because E19 is nowhere
- About 1, for the word "code" alone
- <span data-correct>About 1.8, nearly a perfect match</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a perfect stranger" uses="scan_table,bm25,page_pictures">
<script type="text/x-python" data-part="starter">
pages = scan_all()
images, texts = image_index(pages), text_index(pages)
for question in ("What does code E17 mean?", "What does code E19 mean?"):
    print(question, [(name, round(score, 2)) for name, score in search_images(question, images)[:2]])

print("e19 looks like e17:", round(dot(encode_word("e19"), encode_word("e17")), 2))
print("pages whose text holds e19:", [name for name, score in search("E19", texts)])
</script>
</py-cell>

<div slot="why">

**1.81.** E19 and E17 differ in one small character, so their pictures agree to 0.81. The search returns page 4, the page about E17, with a score that looks convincing. The page is about the wrong fault.

A text search for `E19` returns an empty list. That is a useful answer: you can say "this code is not in the guide".

This is the price of soft matching. It forgives dirt, and it also forgives a wrong digit. A trained model is not a pixel comparison, so its mistakes will look different. But every vector search returns *something*, as you saw in [Saying "I don't know"](#/l/9-rag/saying-i-dont-know). For part numbers, codes and names, keep an exact search beside it.

<figure class="hand-note">
<svg viewBox="0 0 440 120" role="img" aria-label="Asked for E19. Images: E17 looks close, 0.81. Text: nothing found, and that is an answer.">
  <text x="12" y="30" font-size="19">asked for E19</text>
  <text x="12" y="66" font-size="18">images: "E17 looks close" 0.81</text>
  <path class="ink no" d="M8 61 L268 55"/>
  <text x="12" y="102" font-size="18">text: nothing found</text>
  <path class="ink hl" d="M58 110 Q110 116 166 109"/>
  <text x="190" y="102" font-size="15" class="soft">an empty list is an answer</text>
</svg>
</figure>

</div>
</break-it>

## In real models

What we expect to last:

- **Every conversion loses something.** OCR loses drawings and layout. Vectors lose exact characters.
- **Two routes with different misses are worth more than one better route.**
- **Finding the page is half of the job.** The model that answers must see the page too, as a picture, or the chart is lost one step later.

**[[ColPali|colpali]]** is the paper that made this route popular. It cuts a page into 1,024 patches and gives each a vector of 128 numbers. The vectors come from a [[vision model|multimodal-model]] with 3 billion parameters, trained so that questions and their pages score high under MaxSim. The authors' reason was speed as well as pictures. Preparing one page took 0.39 seconds, against 7.22 for their OCR pipeline, which also found the layout and described every figure.

<right-now checked="2026-12-26">

**Do page images win?** Three papers from 2026, three answers. <claim-tag kind="documented"></claim-tag>

| Paper | Pages | Result |
|---|---|---|
| ViDoRe V3 | About 26,000 pages rich in visuals, 3,099 questions | "visual retrievers outperform textual ones" |
| IRPAPERS | 3,230 pages of 166 research papers, 180 questions | Right page first: text 46%, images 43%, both together 49% |
| ArXivDoc | Research papers, from their LaTeX source | "text-based representations are most effective, even for figure-based queries" |

The last one has a reason worth knowing: a figure in a paper has a caption, and the text around it talks about it. In IRPAPERS 22 questions worked only with text and 18 only with images, the pattern you saw in step 3. The numbers are for open models. A commercial image model reached 58% there. The first ViDoRe was published in the ColPali paper itself, and IRPAPERS from a company that sells a vector database.

**The library has moved.** The README of `colpali-engine` says it "is now deprecated" and recommends Sentence Transformers, whose version 6 has a class for this. We copied the call from that README and did not run it, because the model is far too large for this page:

```python
model = MultiVectorEncoder("vidore/colqwen2.5-v0.2")
query_embeddings = model.encode_query(queries)
document_embeddings = model.encode_document(images)      # paths of page pictures
scores = model.similarity(query_embeddings, document_embeddings)
```

Sources: [ColPali](https://arxiv.org/abs/2407.01449) · [ViDoRe V3](https://arxiv.org/abs/2601.08620) · [IRPAPERS](https://arxiv.org/abs/2602.17687) · [ArXivDoc](https://arxiv.org/abs/2604.18508) · [ColPali README](https://github.com/illuin-tech/colpali)

</right-now>

**What to do with this as an engineer**

1. Count first. Take 50 real questions and mark how many have their answer only in a drawing, a chart or the layout. If it is two, a caption for those figures may be enough.
2. Start with the text route. It is cheap, exact, easy to debug and easy to cite.
3. Add page images for the document types where text misses. Compare the misses, as in step 3.
4. Send the found page to the answering model as a picture, with its text if you have it.

## Go deeper

### Exercise: use both lists

The misses had nothing in common, so together the two ways could reach 14. The scores do not have the same scale: BM25 gives 0.99 where MaxSim gives 2.57. [Hybrid search](#/l/9-rag/hybrid-search) solved that with ranks. Here you use the other common way, the one IRPAPERS used: stretch each list so that its best score is 1 and its worst 0, then add half of each.

<py-cell id="d1-fuse" title="Exercise · stretch, then add" uses="scan_table,bm25,page_pictures">
<script type="text/x-python" data-part="starter">
def scaled(ranking):
    """{page: score between 0 and 1}. The best page gets 1, the worst in the list gets 0."""
    if not ranking:
        return {}
    low, high = min(s for _, s in ranking), max(s for _, s in ranking)
    return {name: ____ if high > low else 1.0 for name, s in ranking}

def fuse(one, two, share=0.5):
    a, b = scaled(one), scaled(two)
    total = {name: ____ for name in {*a, *b}}          # a page may be missing from one of them
    return sorted(total.items(), key=lambda x: (-x[1], x[0]))

for speckle, seed in ((0, 1), (0.08, 1), (0.08, 2), (0.08, 3)):
    pages = scan_all(speckle, seed)
    texts, images = text_index(pages), image_index(pages)
    ways = {"text": lambda q: search_text(q, texts), "images": lambda q: search_images(q, images),
            "both": lambda q: fuse(search_text(q, texts), search_images(q, images))}
    print(f"dirt {speckle:.0%}, scan {seed}:", {name: len(first_hits(find)) for name, find in ways.items()})
</script>
<script type="text/x-python" data-part="solution">
def scaled(ranking):
    """{page: score between 0 and 1}. The best page gets 1, the worst in the list gets 0."""
    if not ranking:
        return {}
    low, high = min(s for _, s in ranking), max(s for _, s in ranking)
    return {name: (s - low) / (high - low) if high > low else 1.0 for name, s in ranking}

def fuse(one, two, share=0.5):
    a, b = scaled(one), scaled(two)
    total = {name: share * a.get(name, 0) + (1 - share) * b.get(name, 0) for name in {*a, *b}}
    return sorted(total.items(), key=lambda x: (-x[1], x[0]))

for speckle, seed in ((0, 1), (0.08, 1), (0.08, 2), (0.08, 3)):
    pages = scan_all(speckle, seed)
    texts, images = text_index(pages), image_index(pages)
    ways = {"text": lambda q: search_text(q, texts), "images": lambda q: search_images(q, images),
            "both": lambda q: fuse(search_text(q, texts), search_images(q, images))}
    print(f"dirt {speckle:.0%}, scan {seed}:", {name: len(first_hits(find)) for name, find in ways.items()})
</script>
<script type="text/x-python" data-part="check">
_s = scaled([("a", 3.0), ("b", 2.0), ("c", 1.0)])
assert _s == {"a": 1.0, "b": 0.5, "c": 0.0}, f"Scores 3, 2, 1 become 1, 0.5, 0. Yours: {_s}. Take the lowest off, then divide by high - low."
_f = dict(fuse([("a", 5.0), ("b", 1.0)], [("b", 0.9), ("c", 0.1)]))
assert set(_f) == {"a", "b", "c"}, "A page that is in only one list must stay in the result. Use a.get(name, 0)."
assert _f == {"a": 0.5, "b": 0.5, "c": 0.0}, f"a: half of 1 plus half of 0. b: half of 0 plus half of 1. Yours: {_f}."
_g = dict(fuse([("a", 5.0), ("b", 1.0)], [("b", 0.9), ("c", 0.1)], share=0.8))
assert _g["a"] == 0.8 and abs(_g["b"] - 0.2) < 1e-9, "Use `share` for the first list and `1 - share` for the second."
</script>
<div data-hint>Stretching: <code>(s - low) / (high - low)</code></div>
<div data-hint><code>share * a.get(name, 0) + (1 - share) * b.get(name, 0)</code></div>
</py-cell>

Together they find 13 on the clean pages and on two of the three dirty scans. On the third scan it is 11, one *less* than images alone with 12. A confident mistake of one way can outvote the other. So fusion raises the usual result and gives no guarantee, and three scans are too few to say how often it hurts.

The clean miss is "When is the depot open?" The text is right about page 9. The images are sure of page 8, which has the word DEPOT on the grid.

### Exercise: what the vectors weigh

This is where the image route costs money. One ColPali page is 1,030 vectors (6 come from a short instruction that is encoded along with the picture), of 128 numbers, of 2 bytes each. Two savings are common. Drop the patches of empty paper, and keep one bit of each number: is it above zero or not?

<py-cell id="d2-weight" title="Exercise · fewer vectors, fewer bits" uses="scan_table,bm25,page_pictures">
<script type="text/x-python" data-part="starter">
def page_bytes(vectors, numbers, bits):
    return ____                                      # 8 bits are a byte

def without_paper(page_vectors):
    return [v for v in page_vectors if ____]         # encode() turned empty paper into zeros

def signs(v):
    return [1 / math.sqrt(len(v)) if x > 0 else -1 / math.sqrt(len(v)) for x in v]

colpali = page_bytes(1030, 128, 16)
print(f"one ColPali page: {colpali:,.0f} bytes. A million pages: {colpali / 1000:.0f} GB")

full = image_index(scan_all())
kept = {name: without_paper(page) for name, page in full.items()}
small = {name: [signs(v) for v in page] for name, page in kept.items()}
for name, index, bits in (("all patches", full, 32), ("without paper", kept, 32), ("and one bit each", small, 1)):
    count = sum(len(page) for page in index.values())
    hits = len(first_hits(lambda q: search_images(q, index)))
    print(f"{name:17} {count:4} vectors {page_bytes(count, 384, bits):9,.0f} bytes, {hits} of 14")
</script>
<script type="text/x-python" data-part="solution">
def page_bytes(vectors, numbers, bits):
    return vectors * numbers * bits / 8              # 8 bits are a byte

def without_paper(page_vectors):
    return [v for v in page_vectors if any(v)]       # encode() turned empty paper into zeros

def signs(v):
    return [1 / math.sqrt(len(v)) if x > 0 else -1 / math.sqrt(len(v)) for x in v]

colpali = page_bytes(1030, 128, 16)
print(f"one ColPali page: {colpali:,.0f} bytes. A million pages: {colpali / 1000:.0f} GB")

full = image_index(scan_all())
kept = {name: without_paper(page) for name, page in full.items()}
small = {name: [signs(v) for v in page] for name, page in kept.items()}
for name, index, bits in (("all patches", full, 32), ("without paper", kept, 32), ("and one bit each", small, 1)):
    count = sum(len(page) for page in index.values())
    hits = len(first_hits(lambda q: search_images(q, index)))
    print(f"{name:17} {count:4} vectors {page_bytes(count, 384, bits):9,.0f} bytes, {hits} of 14")
</script>
<script type="text/x-python" data-part="check">
assert page_bytes(1030, 128, 16) == 263680, f"1,030 vectors of 128 numbers of 16 bits are 263,680 bytes. Yours: {page_bytes(1030, 128, 16)}. Multiply all three and divide by 8."
_w = without_paper([[0, 0], [0.6, -0.8], [-1.0, 0.0]])
assert [0, 0] not in _w, "A vector of zeros is empty paper and should go. any(v) is true when at least one number is not zero."
assert _w == [[0.6, -0.8], [-1.0, 0.0]], f"Two vectors hold something, and both should stay. Yours: {_w}. Do not test the sum: ink and paper can cancel."
</script>
<div data-hint><code>any(v)</code> is true when at least one number is not zero.</div>
<div data-hint><code>vectors * numbers * bits / 8</code></div>
</py-cell>

A million ColPali pages are about 264 GB before any index. With one bit for each number it would be 16.5 GB. In our toy, 331,776 bytes became 4,128, with the same 12 of 14.

Two warnings. Our patches are pictures of black and white, so one bit loses almost nothing, and a trained vector loses more. And "empty paper" is easy only on a clean page: with 8% dirt no patch is exactly zero, and `without_paper` keeps all 216.

The paper used a related idea, [[token pooling|token-pooling]]: similar patches are merged into their average. With a third of the vectors left, 97.8% of the retrieval quality remained. The set with the most text on its pages did clearly worse, because there little is redundant.

[Product quantization](#/l/9-rag/product-quantization) shrinks each vector in a finer way than one bit.

### Searching a million pages

MaxSim compares every word with every patch. For a question of 15 tokens and a million ColPali pages that is 15 × 1,030 × 1,000,000, over 15 billion dot products. The paper measured about 1 ms for 1,000 pages, so a million would take about a second if it grows evenly. That is too slow to do for everyone.

So production systems do it in two rounds, the shape you know from [reranking](#/l/9-rag/reranking): a cheap search finds a few hundred candidates, and MaxSim sorts them. The cheap round can be BM25 over the OCR text, one averaged vector for each page, or a search for single patches in [HNSW](#/l/9-rag/hnsw-1-the-graph). A page the cheap round misses is gone. Experiment 1 shows how badly an average can do that, so measure the first round alone.

### Resolution decides what can be seen

A model shrinks every page to the size it accepts. In ColPali 1,024 patches are 32 rows of 32. Each patch covers 1/32 of the height of the page, more than one line of small print. If you cannot read a footnote on the shrunk picture, the model cannot either. The authors tried half the patches, and the score fell by 24.8 points.

Check it yourself before you blame the model: shrink a page to the model's input size, open it, and read it.

### Why words off the grid failed

Our encoder compares a patch pixel by pixel, so a word moved by one letter is a different picture. Real models do not work like that. In ColPali every patch passes through a transformer and sees the others, so a word cut by a border can still be recognised. We can only say that this specific failure belongs to our toy, not that real models have no failure of this kind.

A cheap repair for the toy is to let patches overlap. With a new patch every 4 letters there are 378 vectors instead of 216, and q14 is found: 13 of 14.

### Citing a page image

With text you can quote the sentence. With a page image you have a page number and, for each word, the best patch. The ColPali paper draws these as a map over the page. It shows why the page was *found*. It does not show that the answer is *true*. Show the reader the page picture itself, so a person can check. [Citations](#/l/9-rag/citations) covers the rest.

### Permissions and deletion

A page picture holds everything on the page, also the part your text cleaning would have removed: a signature, a name in the margin, a stamp. If you remove personal data from text, the picture needs its own step. The picture, its vectors and its text are three copies of one page. Delete them together.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Charts are found, and the answer ignores them | The answering model got only the OCR text | Log exactly what was sent |
| Long questions score higher than short ones | MaxSim is a sum over words | Compare scores only within one question, never against a fixed limit |
| A wrong part number, high score | Soft matching | An exact search beside it |
| Small print is never found | The page was shrunk | Look at the shrunk picture |
| Quality fell after adding an index | The first round misses pages | Recall of the first round alone |
| Turned pages are never found | No model saw them upright | Turn the page before encoding |

### Trade-offs

| | OCR, then text | Page images | Both |
|---|---|---|---|
| Finds | Exact words, codes, names | Charts, drawings, layout | Most |
| Blind to | Drawings | Exact characters | What both miss |
| Prepare a page | OCR, layout, cleaning | One pass of a vision model, on a GPU | Both |
| Store a page | A few KB | 257.5 KB for ColPali, before savings | Both |
| Debug a miss | Read the text | Look at the best patches | Two places to look |
| Answering model | Any | Must accept pictures | Must accept pictures |

There is a third route between them: let a vision model describe each figure in words once, and index that text. The search stays simple and exact. You pay one model call for each figure, and you can only find what the description mentions.

### Harder exercises

1. Make patches overlap, a new one every 4 letters, and confirm the 13 of 14. Which question is still missed, and which page wins?
2. Give the fusion a rule: if the question contains a code such as E17, trust only the text. Test it with E19.
3. Write captions for the four drawings, add them to the OCR text, and run the text route again. Is the image route still worth it for this guide?

### Interview questions

**When would you search page images instead of extracted text?**
When the answer often sits in charts, drawings or layout, or when extraction keeps failing on the document type. I would show it with real questions: mark which ones text misses, and check that images catch those. Otherwise text is cheaper, exact and easier to debug.

**What is late interaction?**
Question and page are encoded separately, each into many vectors. At search time every question vector takes its best page vector, and these maxima are added. Pages can be prepared in advance, unlike with a cross-encoder, and details are not averaged away, unlike with one vector. The price is storage and slower scoring.

**A million pages. What does the index cost, and how do you shrink it?**
With ColPali's numbers, 1,030 × 128 × 2 = 263,680 bytes a page (the paper's 257.5 KB, counted in units of 1,024), so about 264 GB. I would drop or merge redundant patches, store fewer bits, and use a cheap first round so that the full score runs only on candidates. Each step gets its own measurement.

**The image search returns a confident wrong page for a part number. Why?**
Similar strings look similar, and a nearest neighbour always exists. I add an exact search for identifiers and let an empty result there count as an answer.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

How is the MaxSim score of a page computed?

<div slot="answer">

For each word of the question, take the best score over all patches of the page. Add these best scores.

</div>
</recall-q>
<recall-q id="r2">

On the clean pages text found 11 of 14 and images 12. What was more useful to know than these two numbers?

<div slot="answer">

Which questions each one missed. Text missed three facts in drawings, images missed two questions about running text, and no miss was shared. So using both can help.

</div>
</recall-q>
<recall-q id="r3">

A code is on no page. What does each search return?

<div slot="answer">

The image search returns the page with the most similar code, with a high score. The exact text search for the code returns nothing, which is a usable answer.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="colpali-2024,colpali-readme-2026,irpapers-2026,arxivdoc-2026"></res-list>
