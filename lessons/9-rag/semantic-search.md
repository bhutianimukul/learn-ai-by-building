---
id: 9-rag/semantic-search
title: Semantic search with embeddings
build: Embed 25 documents once, embed each question, and rank by cosine similarity with one matrix product in NumPy.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["embedding", "cosine-similarity", "numpy-matmul", "numpy-axis"]
widget: semantic-search
sources:
  - Reimers and Gurevych, Sentence-BERT | https://arxiv.org/abs/1908.10084 | 2019-08-27
  - all-MiniLM-L6-v2, model card | https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2 | opened 2026-12-26
  - Sentence Transformers, Semantic Search | https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html | opened 2026-12-26
  - Voyage AI, embeddings documentation | https://docs.voyageai.com/docs/embeddings | opened 2026-12-26
  - Yelp Engineering, Beyond the Menu Tree | https://engineeringblog.yelp.com/2026/05/beyond-menu-tree.html | 2026-05-27
---

The keyword search of the last lesson had one failure that no setting repairs: "My computer was taken" does not find "Lost or stolen laptop", because the two share no telling word. In this lesson you search the same handbook by meaning. An embedding model turns every document into a row of numbers, once. A question becomes a row too, and one matrix product compares it with all of them.

### What runs on this page

- **The documents** are the 25 of the invented Brindle Lockers handbook, with the same 30 labelled questions as before.
- **The model** is all-MiniLM-L6-v2, a small open [[embedding model|embedding-model]]. It makes 384 numbers for any text.
- **In the Python cells** its output is a recording, made once on a rented server. Python in the browser cannot run the model, so `embed(text)` looks the text up.
- **In the Play box** the five example questions use the same recording. For a question you type yourself, the same model runs in your browser. Its numbers can differ from the recording in the last decimals.

## Predict

<predict-q id="p-passes" kind="number" answer="1025" accept="1025|1,025">

You have 25 documents. This week 1,000 questions arrive, and you search by meaning. How many texts does the embedding model have to read in total?

<div slot="reveal">

**1,025.** Each document once, when you add it, and each question once, when it is asked. The comparison itself is arithmetic on stored numbers, with no model.

If the model had to read every question together with every document, it would be 25,000 readings. This is what makes the method usable, and it has a price: a document's numbers are fixed before anyone has asked anything.

</div>
</predict-q>

## Play

Three things to try:

1. The box starts with the laptop question. The last lesson's search put the right article at number 7. Where is it now?
2. Press **What does error E41 mean?** and compare the first two scores. An error code has no meaning in ordinary language. How sure does the search look?
3. Press **Who won the football match yesterday?** The handbook says nothing about it. What do you get?

<meaning-search id="ms" query="My computer was taken from my bag on the train"></meaning-search>

The player shows what happened to your last question.

<flow-player flow="meaning-rank" input-from="#ms" title="One question against 25 rows"></flow-player>

## The idea

<catch-up id="embedding">

In this lesson: "Lost or stolen laptop. Tell the security team…" becomes 384 numbers, and so does "My computer was taken from my bag on the train".

</catch-up>

[[Semantic search|semantic-search]] has two halves that run at different times.

<figure class="hand-note">
<svg viewBox="0 0 460 210" role="img" aria-label="Before any question: 25 documents go through the model and become the matrix D, 25 rows of 384 numbers. When a question comes: the question goes through the same model and becomes q, 384 numbers. D at q gives 25 scores.">
  <text x="12" y="30" font-size="18" class="soft">once, when a document is added</text>
  <text x="12" y="62" font-size="19">25 documents</text>
  <path class="ink" d="M136 56 L172 56 M162 49 L174 56 L162 63"/>
  <text x="184" y="62" font-size="19">model</text>
  <path class="ink" d="M242 56 L278 56 M268 49 L280 56 L268 63"/>
  <text x="290" y="62" font-size="19">D: 25 × 384</text>
  <text x="12" y="110" font-size="18" class="soft">at every question</text>
  <text x="12" y="142" font-size="19">1 question</text>
  <path class="ink" d="M136 136 L172 136 M162 129 L174 136 L162 143"/>
  <text x="184" y="142" font-size="19">same model</text>
  <path class="ink" d="M284 136 L310 136 M300 129 L312 136 L300 143"/>
  <text x="322" y="142" font-size="19">q: 384</text>
  <text x="12" y="192" font-size="22">D @ q  =  25 scores</text>
  <path class="ink hl" d="M10 201 Q100 208 206 200"/>
</svg>
</figure>

You know this split from software: it is an index built at write time and read at query time. The difference is what is stored. The keyword index holds words that you can read. This one holds numbers that only the same model can produce, so documents and questions must go through the same model.

<catch-up id="cosine-similarity">

In this lesson: every row is scaled to length 1 when it is stored. Then the dot product of a row and the question is their cosine similarity, and the division is already done.

</catch-up>

Work through it with two numbers per text instead of 384. We made these up, so that you can check them by hand:

| Row of D | Numbers | Dot product with q = [0.6, 0.8] |
|---|---|---|
| refund policy | [1, 0] | 1 × 0.6 + 0 × 0.8 = 0.60 |
| lost laptop | [0, 1] | 0 × 0.6 + 1 × 0.8 = 0.80 |
| annual leave | [0.8, 0.6] | 0.8 × 0.6 + 0.6 × 0.8 = **0.96** |

All four have length 1. The third row wins because it points most nearly the same way as q.

<catch-up id="numpy-matmul">

In this lesson: `D @ q` does those three lines at once, one dot product for each row of D.

</catch-up>

<predict-q id="p-shape" kind="number" answer="25">

D has shape (25, 384) and q has shape (384,). How many numbers are in `D @ q`?

<div slot="reveal">

**25**, one per document. The 384 is the size both sides share, and it vanishes. If you ever get 384 scores back, you multiplied the wrong way round.

</div>
</predict-q>

One more difference from keyword search. There, a document that shares no word gets no score. Here **every document gets a score for every question**. "No result" does not exist unless you add it. Break it comes back to this.

## Code along

Four steps, now with NumPy. Already loaded: `TEXTS` (id → title and text), `embed(text)` (384 numbers, from the recording) and the 30 questions.

### Step 1: one row per document

<catch-up id="numpy-axis">

In this lesson: the matrix has one row per document. The length of a row is taken across its 384 columns, which is axis 1.

</catch-up>

<py-cell id="s1-matrix" title="Step 1 · the matrix D" uses="handbook,handbook_vectors" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

def normalise(M):
    # Divide each row by its own length. Lengths must have shape (rows, 1) to divide row by row.
    return M / np.linalg.norm(M, axis=____, keepdims=True)

def embed_documents(texts):
    ids = list(texts)                                  # row 0 belongs to ids[0], and so on
    rows = [____ for doc_id in ids]                    # the embedding of this document's text
    return ids, normalise(np.array(rows))

print(normalise(np.array([[3.0, 4.0], [0.0, 2.0]])))
ids, D = embed_documents(TEXTS)
print("D has shape", D.shape)
</script>
<script type="text/x-python" data-part="solution">
import numpy as np

def normalise(M):
    # Divide each row by its own length. Lengths must have shape (rows, 1) to divide row by row.
    return M / np.linalg.norm(M, axis=1, keepdims=True)

def embed_documents(texts):
    ids = list(texts)                                  # row 0 belongs to ids[0], and so on
    rows = [embed(texts[doc_id]) for doc_id in ids]    # the embedding of this document's text
    return ids, normalise(np.array(rows))

print(normalise(np.array([[3.0, 4.0], [0.0, 2.0]])))
ids, D = embed_documents(TEXTS)
print("D has shape", D.shape)
</script>
<script type="text/x-python" data-part="check">
_n = normalise(np.array([[3.0, 4.0], [0.0, 2.0]]))
assert np.allclose(_n, np.array([[0.6, 0.8], [0.0, 1.0]])), f"The row [3, 4] has length 5, so it should become [0.6, 0.8], and [0, 2] should become [0, 1]. Yours: {_n.tolist()}. With axis=0 you get the length of each COLUMN. A row's length runs across the columns: axis=1."
_i, _D = embed_documents(TEXTS)
assert _D.shape == (25, 384), f"D should have 25 rows of 384 numbers. Yours has shape {_D.shape}."
assert _i == list(TEXTS), "ids must be in the same order as the rows of D."
_first = normalise(np.array([embed(TEXTS[_i[3]])]))[0]
assert np.allclose(_D[3], _first), "Row 3 of D is not the embedding of document 3. Embed the text of this document: embed(texts[doc_id])."
</script>
<div data-hint>You want one length per row. The axis you name is the one that disappears, so name the 384: <code>axis=1</code>.</div>
<div data-hint><code>embed(texts[doc_id])</code>. A <code>KeyError</code> that mentions a document id means you embedded the id instead of the text.</div>
</py-cell>

This is the expensive half, and it is finished. A service saves `ids` and `D` and loads them at start.

### Step 2: every score at once

<py-cell id="s2-scores" title="Step 2 · one product, 25 scores" uses="handbook,handbook_vectors" needs="s1-matrix" packages="numpy">
<script type="text/x-python" data-part="starter">
def score_all(question_vector, D):
    q = normalise(np.array([question_vector]))[0]     # the question's row, length 1
    return ____                                        # one score per document

toy = np.array([[1.0, 0.0], [0.0, 1.0], [0.8, 0.6]])
print(score_all([0.6, 0.8], toy), "<- the table above")

question = "My computer was taken from my bag on the train"
scores = score_all(embed(question), D)
print("shape", scores.shape)
print("lost laptop:", round(float(scores[ids.index("lost-laptop")]), 2), "  annual leave:", round(float(scores[ids.index("annual-leave")]), 2))
</script>
<script type="text/x-python" data-part="solution">
def score_all(question_vector, D):
    q = normalise(np.array([question_vector]))[0]     # the question's row, length 1
    return D @ q                                       # one score per document

toy = np.array([[1.0, 0.0], [0.0, 1.0], [0.8, 0.6]])
print(score_all([0.6, 0.8], toy), "<- the table above")

question = "My computer was taken from my bag on the train"
scores = score_all(embed(question), D)
print("shape", scores.shape)
print("lost laptop:", round(float(scores[ids.index("lost-laptop")]), 2), "  annual leave:", round(float(scores[ids.index("annual-leave")]), 2))
</script>
<script type="text/x-python" data-part="check">
_toy = np.array([[1.0, 0.0], [0.0, 1.0], [0.8, 0.6]])
_s = score_all([0.6, 0.8], _toy)
assert _s.shape == (3,), f"Three rows should give three scores, shape (3,). Yours has shape {_s.shape}. `*` multiplies cell by cell and keeps the grid. You need `@`, with D on the left."
assert np.allclose(_s, np.array([0.6, 0.8, 0.96])), f"The table above gives 0.6, 0.8 and 0.96. Yours: {_s.tolist()}."
assert np.allclose(score_all([6.0, 8.0], _toy), np.array([0.6, 0.8, 0.96])), "A question vector ten times as long points the same way, so its scores should not change. Use q, which was scaled to length 1."
</script>
<div data-hint>A matrix times a vector is written with <code>@</code>. The rows of <code>D</code> are the documents, so <code>D</code> goes first.</div>
<div data-hint><code>D @ q</code></div>
</py-cell>

### Step 3: the best k

<py-cell id="s3-topk" title="Step 3 · keep the best" uses="handbook,handbook_vectors" needs="s1-matrix,s2-scores" packages="numpy">
<script type="text/x-python" data-part="starter">
def top_k(scores, ids, k=3):
    order = np.argsort(____)[:k]              # argsort gives positions, SMALLEST value first
    return [(____, float(scores[i])) for i in order]      # (document id, score)

print(top_k(np.array([0.60, 0.80, 0.96]), ["refund", "laptop", "leave"], k=2))
for doc_id, score in top_k(scores, ids):
    print(f"{score:.2f}  {doc_id}")
</script>
<script type="text/x-python" data-part="solution">
def top_k(scores, ids, k=3):
    order = np.argsort(-scores)[:k]           # argsort gives positions, SMALLEST value first
    return [(ids[i], float(scores[i])) for i in order]    # (document id, score)

print(top_k(np.array([0.60, 0.80, 0.96]), ["refund", "laptop", "leave"], k=2))
for doc_id, score in top_k(scores, ids):
    print(f"{score:.2f}  {doc_id}")
</script>
<script type="text/x-python" data-part="check">
_t = top_k(np.array([0.60, 0.80, 0.96]), ["refund", "laptop", "leave"], k=2)
assert len(_t) == 2, f"k=2 should give two results. Yours gave {len(_t)}."
assert _t[0][0] != "refund", "You returned the WORST documents first. argsort sorts from small to large. Sort the negative scores: np.argsort(-scores)."
assert [d for d, _ in _t] == ["leave", "laptop"], f"Expected the ids leave, then laptop. Yours: {[d for d, _ in _t]}. order holds positions; the id at position i is ids[i]."
assert abs(_t[0][1] - 0.96) < 1e-9, f"The best score is 0.96, not a negative number. Yours is {_t[0][1]}."
</script>
<div data-hint>The largest score has the smallest negative: <code>np.argsort(-scores)</code>.</div>
<div data-hint>Position <code>i</code> belongs to document <code>ids[i]</code>.</div>
</py-cell>

The laptop article is first, with 0.43. The next one, on restarting a BX-210, has 0.32. No synonym list was written. The model was trained on more than a billion pairs of texts that belong together, and that is where it learned to put "computer … taken" near "stolen laptop".

### Step 4: the same 30 questions

Put it together, and count as you did for BM25. BM25's own board is printed first.

<py-cell id="s4-search" title="Step 4 · search by meaning, scored" uses="handbook,handbook_vectors,bm25" needs="s1-matrix,s2-scores,s3-topk" packages="numpy">
<script type="text/x-python" data-part="starter">
def by_meaning(question, k=3):
    return top_k(____, ids, k)                # the scores of this question against D

index = build_index(TEXTS)                    # last lesson's BM25
words_first = lambda question: [doc_id for doc_id, _ in search(question, index)]
meaning_first = lambda question: [doc_id for doc_id, _ in by_meaning(question)]

print("BM25")
show_board(scoreboard(words_first))
print("MEANING")
show_board(scoreboard(meaning_first))

for q in QUESTIONS:                           # where the two disagree about being right
    a, b = words_first(q["text"])[0] in q["answers"], meaning_first(q["text"])[0] in q["answers"]
    if a != b:
        print("only BM25   " if a else "only meaning", q["text"])
</script>
<script type="text/x-python" data-part="solution">
def by_meaning(question, k=3):
    return top_k(score_all(embed(question), D), ids, k)      # the scores of this question against D

index = build_index(TEXTS)                    # last lesson's BM25
words_first = lambda question: [doc_id for doc_id, _ in search(question, index)]
meaning_first = lambda question: [doc_id for doc_id, _ in by_meaning(question)]

print("BM25")
show_board(scoreboard(words_first))
print("MEANING")
show_board(scoreboard(meaning_first))

for q in QUESTIONS:                           # where the two disagree about being right
    a, b = words_first(q["text"])[0] in q["answers"], meaning_first(q["text"])[0] in q["answers"]
    if a != b:
        print("only BM25   " if a else "only meaning", q["text"])
</script>
<script type="text/x-python" data-part="check">
def _cos(a, b):
    return sum(x * y for x, y in zip(a, b)) / (sum(x * x for x in a) ** 0.5 * sum(y * y for y in b) ** 0.5)
for _q in QUESTIONS[::7]:
    _true = max(TEXTS, key=lambda d: _cos(embed(_q["text"]), embed(TEXTS[d])))
    _got = by_meaning(_q["text"])
    assert len(_got) == 3, f"by_meaning should return the best 3. Yours returned {len(_got)}."
    assert _got[0][0] == _true, f"For '{_q['text']}' the highest cosine belongs to {_true}. Yours returned {_got[0][0]}. Did you score this question, with embed(question)?"
assert by_meaning("The doors are frozen shut", k=5)[4], "k should be passed on to top_k."
</script>
<div data-hint>Step 2 gives the scores: <code>score_all(…, D)</code>. Its first argument is a vector, not a text.</div>
<div data-hint><code>score_all(embed(question), D)</code>. If every question returns the same documents, you used <code>scores</code> from step 2, which belongs to the laptop question.</div>
</py-cell>

Right document first, out of our 30 questions:

| The question… | BM25 | Meaning |
|---|---|---|
| uses the document's words (10) | 9 | 10 |
| says it in other words (12) | 4 | 7 |
| has two documents that look right (8) | 5 | 6 |
| all (30) | 18 | 23 |
| all, in the first three | 25 | 27 |

The largest gain is in the second row, the one no BM25 setting could move. It is not a clean win. Nine questions are right only by meaning, and four only by BM25. "The machine has lost its internet connection" now finds the *lost* laptop. And 7 of 12 leaves five questions in other words that this small model also misses.

Do not lean on the third row. For "How large a refund can a support agent approve?" the current and the old policy both show 0.53. The current one is ahead by less than 0.001, and nothing in the question favours it.

The set is small and we wrote it, so take from it *where* the two differ, not how often. If your browser's model scores a question a hair differently from this table, that is the last decimals, and a near tie like the refund one could even swap. [The next lesson](#/l/9-rag/keyword-vs-semantic) puts the two searches side by side.

## Break it

<break-it id="b1">

**Experiment 1: two models.** Someone upgrades the embedding model of the question service. The stored documents were made by the old model. Both give 384 numbers of length 1. We have only one model on this page, so the cell imitates a second one: it reverses the order of the numbers in every document row. Sizes and lengths stay the same, but position 7 no longer means what the question's position 7 means.

<predict-q id="b1-p" kind="choice">

What happens to the 30 questions?

- NumPy raises an error
- The search gets a little worse
- <span data-correct>It answers about as well as picking at random, with no error</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · documents from another model" uses="handbook,handbook_vectors,semantic" packages="numpy">
<script type="text/x-python" data-part="starter">
ids, D = embed_documents(TEXTS, embed)
other = D[:, ::-1]                        # same shape, same lengths, another "language" of numbers
print("shapes:", D.shape, other.shape)

for name, matrix in (("same model", D), ("documents from another model", other)):
    print(name)
    show_board(scoreboard(lambda question: [d for d, _ in semantic_search(question, ids, matrix, embed)]))
    for doc_id, score in semantic_search("My computer was taken from my bag on the train", ids, matrix, embed):
        print(f"   {score:.2f}  {doc_id}")
</script>
</py-cell>

<div slot="why">

**The right document is first once in 30 questions, down from 23, and nothing raised an error.** Guessing would give about one. The shapes fit, the lengths are 1, and every question still gets three documents with scores.

The numbers of an embedding have no meaning outside the model that made them. A model upgrade is therefore a data migration: every stored document has to be embedded again, and questions must switch over at the same moment. Store the model's exact name and version beside the matrix, and refuse to start when it differs from the model that embeds the questions. A test helps too: embed one stored text again and check that its cosine with its own row is about 1.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a question the handbook cannot answer.** "Who won the football match yesterday?"

<predict-q id="b2-p" kind="number" answer="3">

The search is called with k = 3. How many documents come back?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · nothing to find" uses="handbook,handbook_vectors,semantic" packages="numpy">
<script type="text/x-python" data-part="starter">
ids, D = embed_documents(TEXTS, embed)

print("QUESTIONS WITH NO ANSWER IN THE HANDBOOK")
for q in NO_ANSWER:
    found = semantic_search(q["text"], ids, D, embed)
    print(f"   {len(found)} documents, best {found[0][1]:.2f}  {found[0][0]:22} {q['text']}")

print("QUESTIONS IT ANSWERS CORRECTLY, WEAKEST SCORES FIRST")
right = []
for q in QUESTIONS:
    doc_id, score = semantic_search(q["text"], ids, D, embed)[0]
    if doc_id in q["answers"]:
        right.append((score, doc_id, q["text"]))
for score, doc_id, text in sorted(right)[:4]:
    print(f"   best {score:.2f}  {doc_id:22} {text}")
</script>
</py-cell>

<div slot="why">

**Three.** The search returns the k nearest rows, and there is always a nearest row. "Nothing found" is not a possible answer. If a chat model receives these three as "the relevant documents", it has been handed a reason to invent something.

The obvious repair is a cutoff: return nothing below some score. Look at the two lists. The football question is easy: its best score is 0.15. But "How much does a locker cost to buy?" reaches 0.40, on the article about an empty locker. And one correct answer, to "Someone wants us to forget everything we know about them", scores only 0.15. The two groups overlap, so no cutoff separates them. A cutoff trades one mistake for the other, and Go deeper lets you measure the trade.

</div>
</break-it>

## In real models

What we expect to last:

- **Embed documents once, questions as they come, compare with arithmetic.** The Sentence-BERT paper (2019) made this practical for sentences. Finding the most similar pair among 10,000 sentences took about 65 hours with a model that must read both sentences of each pair, and about 5 seconds with one embedding per sentence.
- **The same model on both sides, always.** A new model means a new index.
- **Every document gets a score.** Deciding that nothing fits is your job.
- **Similar is not the same as correct.** The rows of the old and the new refund policy have a cosine of 0.99. Meaning cannot see which is current, any more than words could. The repair is the one from the last lesson: delete the old version, or use its date.

<right-now checked="2026-12-26">

**What some current documentation says.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

- **all-MiniLM-L6-v2**, the model here: 384 numbers, and "input text longer than 256 word pieces is truncated". Trained on 1,170,060,424 sentence pairs. Licence Apache 2.0.
- **Sentence Transformers**: comparing with every row by hand is fine "for small corpora (up to about 1 million entries)". Beyond that it points to approximate search.
- **Voyage AI** treats the two sides differently. For search it recommends saying whether a text is a query or a document, and then puts a short instruction before it: "Represent the query for retrieving supporting documents:" or "Represent the document for retrieval:".

Sources: [model card](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) · [Sentence Transformers](https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html) · [Voyage AI](https://docs.voyageai.com/docs/embeddings)

</right-now>

### What would you embed?

Read the problem and decide before you open the card.

<wild-card id="yelp-support-vectorstore" ask></wild-card>

**What to do with this as an engineer**

1. Start with a plain matrix and `D @ q`. It is exact, it is one line, and at 25 or 25,000 documents it needs no database.
2. Keep model name, version and settings with the vectors, and check them at start.
3. Score it on the same labelled questions as BM25, by group. Keep both if each wins some.
4. Collect questions with no answer from day one. Without them you cannot choose a cutoff.

## Go deeper

### The price of reading the document first

A model that reads the question and the document together can notice that "taken" here means stolen, or that the question asks about a BX-210 and the text is about a BX-200. That design is called a [[cross-encoder]]. It gives one score for one pair, and nothing can be stored: a new question means reading every document again.

One embedding per text is the other design, a [[bi-encoder]]. The document is squeezed into 384 numbers before anyone knows what will be asked. That is lossy, and it is what makes the search cheap. The arithmetic behind the paper's example: 10,000 sentences form 10,000 × 9,999 ÷ 2 = 49,995,000 pairs. The first design reads nearly 50 million pairs. The second reads 10,000 texts.

Real systems often use both: the cheap design finds a few dozen candidates, and the careful one puts them in order. [Reranking](#/l/9-rag/reranking) builds the second half.

### All questions in one product

You have 30 questions to score, or a batch from a queue. A loop works. Two matrices do it in one step, which is how evaluation runs stay fast.

<py-cell id="d1-batch" title="Exercise · 30 questions at once" uses="handbook,handbook_vectors,semantic" packages="numpy">
<script type="text/x-python" data-part="starter">
ids, D = embed_documents(TEXTS, embed)
Q = normalise(np.array([embed(q["text"]) for q in QUESTIONS]))       # (30, 384)

S = ____                                      # one row per question, one column per document
print("S has shape", S.shape)

best = S.argmax(axis=____)                    # for each question, the column of its highest score
first = [ids[i] for i in best]
print("right document first:", sum(doc_id in q["answers"] for doc_id, q in zip(first, QUESTIONS)), "of 30")
</script>
<script type="text/x-python" data-part="solution">
ids, D = embed_documents(TEXTS, embed)
Q = normalise(np.array([embed(q["text"]) for q in QUESTIONS]))       # (30, 384)

S = Q @ D.T                                   # one row per question, one column per document
print("S has shape", S.shape)

best = S.argmax(axis=1)                       # for each question, the column of its highest score
first = [ids[i] for i in best]
print("right document first:", sum(doc_id in q["answers"] for doc_id, q in zip(first, QUESTIONS)), "of 30")
</script>
<script type="text/x-python" data-part="check">
assert S.shape == (30, 25), f"S should have 30 rows (questions) and 25 columns (documents). Yours has shape {S.shape}. Q is (30, 384), so the other side must be (384, 25): that is D.T, the transpose."
assert len(first) == 30, f"There should be one best document per question, 30 in all. Yours: {len(first)}. axis=0 looks down a column and finds the best QUESTION for each document."
_loop = [semantic_search(q["text"], ids, D, embed)[0][0] for q in QUESTIONS]
assert first == _loop, "The batch should agree with one search per question, and it does not."
</script>
<div data-hint>The inner sizes must match: (30, 384) @ (384, 25). <code>.T</code> swaps rows and columns.</div>
<div data-hint>You want one answer per row, so the columns should disappear: <code>axis=1</code>.</div>
</py-cell>

Beware the case where the number of questions equals the number of documents. Then S is square, the wrong axis raises no error, and you report the best question for each document.

### A cutoff is a trade

With a cutoff, the search may answer or stay quiet. That gives four outcomes: a right answer, a wrong answer, a real question refused, and an unanswerable question refused. Two are good and two are mistakes. Write the counter.

<py-cell id="d2-cutoff" title="Exercise · what a cutoff costs" uses="handbook,handbook_vectors,semantic" packages="numpy">
<script type="text/x-python" data-part="starter">
ids, D = embed_documents(TEXTS, embed)
cases = [(q["text"], q["answers"]) for q in QUESTIONS] + [(q["text"], []) for q in NO_ANSWER]

def outcomes(cutoff):
    count = {"right": 0, "wrong": 0, "refused a real question": 0, "refused, correctly": 0}
    for text, answers in cases:
        doc_id, score = semantic_search(text, ids, D, embed)[0]
        if ____:                                        # too weak: stay quiet
            count["refused a real question" if ____ else "refused, correctly"] += 1
        else:
            count["right" if doc_id in answers else "wrong"] += 1
    return count

for cutoff in (0.0, 0.2, 0.3, 0.4, 0.5, 0.6):
    print(cutoff, outcomes(cutoff))
</script>
<script type="text/x-python" data-part="solution">
ids, D = embed_documents(TEXTS, embed)
cases = [(q["text"], q["answers"]) for q in QUESTIONS] + [(q["text"], []) for q in NO_ANSWER]

def outcomes(cutoff):
    count = {"right": 0, "wrong": 0, "refused a real question": 0, "refused, correctly": 0}
    for text, answers in cases:
        doc_id, score = semantic_search(text, ids, D, embed)[0]
        if score < cutoff:                              # too weak: stay quiet
            count["refused a real question" if answers else "refused, correctly"] += 1
        else:
            count["right" if doc_id in answers else "wrong"] += 1
    return count

for cutoff in (0.0, 0.2, 0.3, 0.4, 0.5, 0.6):
    print(cutoff, outcomes(cutoff))
</script>
<script type="text/x-python" data-part="check">
_all = outcomes(1.01)
assert _all["right"] == 0 and _all["wrong"] == 0, f"No cosine is above 1, so a cutoff of 1.01 should refuse everything. Yours: {_all}. The first gap is score < cutoff."
assert _all["refused a real question"] == 30 and _all["refused, correctly"] == 4, f"Refusing everything refuses 30 real questions and 4 unanswerable ones. Yours: {_all}. An unanswerable question has an empty list of answers, and an empty list is false."
_none = outcomes(-1.01)
assert _none["right"] + _none["wrong"] == 34, f"With a cutoff below every cosine nothing is refused. Yours: {_none}."
</script>
<div data-hint>The first gap: <code>score &lt; cutoff</code>.</div>
<div data-hint>A real question has a list with something in it: <code>answers</code>.</div>
</py-cell>

Read down the table. At 0.4 the search still gives 21 right answers and 4 wrong ones, and refuses 6 real questions. At 0.5 no wrong answer is left, and 14 of the 30 real questions are refused. As the cutoff rises, one mistake falls and the other climbs. The two good outcomes move as well: right answers fall, from 21 at 0.4 to 16 at 0.5, and correct refusals can only stay the same or grow. Where to stop is not a question about embeddings. It is about cost: is a wrong refund policy worse than "I could not find that"? Two cautions. Four unanswerable questions are far too few to choose by. And the numbers belong to this model: another model puts its scores in another range, so a cutoff never survives a model change.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Two groups of best scores on one line, unanswerable questions lower and right answers higher, overlapping in the middle. A cutoff anywhere in the overlap makes mistakes on one side or the other.">
  <path class="ink" d="M14 96 L446 96"/>
  <path class="ink" d="M40 84 Q130 20 230 84"/>
  <path class="ink" d="M170 84 Q300 10 430 84"/>
  <text x="44" y="34" font-size="17">no answer</text>
  <text x="312" y="30" font-size="17">right answer</text>
  <path class="ink hl" d="M200 34 L200 106"/>
  <text x="150" y="126" font-size="17">a cutoff here errs both ways</text>
  <text x="14" y="146" font-size="15" class="soft">a sketch, not data</text>
</svg>
</figure>

Later in this module, [Saying "I don't know"](#/l/9-rag/saying-i-dont-know) treats this properly.

### What goes into the row

One row is the only thing the search will ever know about a document, so what you embed matters as much as the model. We embedded the title and the text together. Compare with the title alone.

<py-cell id="d3-titles" title="Try it · titles only" uses="handbook,handbook_vectors,semantic" packages="numpy">
<script type="text/x-python" data-part="starter">
titles = {doc["id"]: doc["title"] for doc in DOCS}

for name, texts in (("title and text", TEXTS), ("title only", titles)):
    ids, D = embed_documents(texts, embed)
    print(name)
    show_board(scoreboard(lambda question: [d for d, _ in semantic_search(question, ids, D, embed)]))
</script>
</py-cell>

In our run, titles alone came out ahead: 26 right against 23. Before you delete the texts, look at the group that moved most, the one with two versions. The old and the new policy have the *same title*, so their rows are identical and their scores tie. The order of the list decides, and the current version happens to stand first. Five of the 26 are such ties, and your count may differ if they fall the other way. On the other 25 questions the titles get 21 right and the full texts 20. That is no difference to act on.

It is still a useful surprise: a few words of title did as well as the whole text. A title is about the whole topic. The text holds the detail a question may ask for, and also detail that has nothing to do with it.

Our documents are at most 51 words long. Long ones are harder in two ways. A row that averages many topics is close to none of them. And this model stops reading at its limit without telling you: whatever comes after is not searchable at all. Cutting documents into pieces is the usual answer, and [Chunking](#/l/9-rag/chunking) is about how.

### A question is not a document

"What does error E41 mean?" and its article do not mean the same thing. One asks, the other answers. The Sentence Transformers documentation makes this distinction. In **symmetric** search, both sides are "of about the same length" and either could be the other: finding duplicate questions. In **asymmetric** search, a short question looks for a longer passage that answers it. It says "it is critical that you choose the right model for your type of task", and points to models trained on real search questions for the second kind. <claim-tag kind="documented"></claim-tag>

Our model is a general one, and we use it for asymmetric search. It works on this handbook as well as the board says. Vendors handle the difference with an instruction in front of each side, as Voyage does above. If your model has such a setting, forgetting it on one side is a quiet bug: scores shift, nothing fails. Voyage says embeddings made with and without it "are compatible", so there you lose quality, not correctness.

### Storage, and the cost of changing your mind

D has 25 × 384 numbers. At 4 bytes each that is 38,400 bytes. A million documents would take 384 × 4 × 1,000,000 = 1,536,000,000 bytes, about 1.5 GB, and one question costs 384 million multiplications. [Brute force](#/l/9-rag/brute-force-search) times that, and the lessons after it avoid it.

<figure class="hand-note">
<svg viewBox="0 0 460 130" role="img" aria-label="A crossed-out mistake: rows from the old model multiplied by a question from the new model. The fix: rows and question from the same model.">
  <text x="12" y="38" font-size="21">D (old model) @ q (new model)</text>
  <path class="ink no" d="M8 33 L306 25"/>
  <text x="322" y="38" font-size="16" class="soft">runs, and is noise</text>
  <text x="12" y="88" font-size="21">D (new model) @ q (new model)</text>
  <path class="ink hl" d="M10 97 Q150 104 306 96"/>
  <text x="12" y="120" font-size="16" class="soft">a new model means every row again</text>
</svg>
</figure>

Keep the original texts. The rows cannot be turned back into words, and every model change starts from the texts again. Plan it like a schema migration: write rows from the new model beside the old ones, compare both on your labelled questions, switch the reader, then delete. Never let one matrix hold rows from two models.

An edited document needs its row replaced and nothing else, which is kinder than BM25, where one new document moves every score. A deleted one has to leave `ids` and `D` together. If they slip by one, every answer after that row is the neighbour of the right one.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Results look random, no error | Documents and questions from different models or versions | Embed a stored text again: its cosine with its row should be about 1 |
| The worst documents come first | `argsort` sorts upwards | Print the first and last score |
| Long rows win every question | Rows were never scaled to length 1 | `np.linalg.norm(D, axis=1)` should be all ones |
| Every answer is plausible but off by one | `ids` and the rows of `D` are out of step | Search for a document's own text: it must find itself |
| `nan` everywhere | An empty text gave a row of zeros, and it was divided by its length | Look for empty documents before embedding |
| Details from late in a document are never found | The text is longer than the model reads | Count tokens and compare with the limit |
| An error code finds its neighbour | Similar codes get similar rows. Here "Locker shows E17" is right, with 0.57 against 0.50 for the E41 article | Test your own codes, and search by words as well |

### Interview questions

**Walk me through semantic search for a help centre.** Offline: clean the articles, cut them if long, embed each, scale to length 1, store the row with its id and the model's version. Online: embed the question with the same model, multiply, take the best k, and decide whether the best is good enough. Measure on labelled questions.

**Why normalise?** With rows of length 1 the dot product is the cosine, so the division happens once, when a row is stored. It also stops a long vector from winning on size.

**You upgrade the embedding model. What breaks?** Everything stored. The rows must all be made again, the cutoff must be chosen again, and nothing will raise an error if you forget.

**When do you need a vector database?** Not at 25 documents. The Sentence Transformers docs call a full scan fine up to about a million rows. You need more when a scan is too slow for your traffic, or when you want filters, updates and backups handled for you. [When plain Postgres is enough](#/l/9-rag/when-postgres-is-enough) puts numbers on it.

**Search returned a document with a score of 0.6. Is it relevant?** Unknown. Scores have no fixed scale. Compare with the scores that right answers and unanswerable questions get from this model on your data.

**BM25 or embeddings?** Test both on the same questions, by group. On this handbook meaning gained most on paraphrase, 7 of 12 against 4, and it found the codes too. BM25 still had four questions to itself, and it can show which word earned each point. If each wins some, combine them: [hybrid search](#/l/9-rag/hybrid-search) shows how.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="documents once when added, each question once when asked">

When does the embedding model run in a semantic search, and what happens at question time?

<div slot="answer">

It reads each document once, when it is added, and each question once, when it is asked. The rest is arithmetic: `D @ q` gives one score per document, and you keep the best k.

</div>
</recall-q>
<recall-q id="r2">

The question service moves to a new embedding model and the stored documents do not. What do you see?

<div slot="answer">

No error, if both models give the same number of dimensions. Results are about as good as guessing. Every document has to be embedded again with the new model.

</div>
</recall-q>
<recall-q id="r3">

A user asks something your documents do not cover. What does semantic search return, and what can you do about it?

<div slot="answer">

The k nearest documents, as always. You can refuse below a cutoff, chosen from labelled questions that include unanswerable ones. The scores of the two groups overlap, so any cutoff makes some mistakes.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="sbert-paper-2019,all-minilm-l6-v2-card,sbert-semantic-search-docs,boykis-what-are-embeddings,beir-paper-2021"></res-list>
