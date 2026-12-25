---
id: 9-rag/keyword-search-bm25
title: Keyword search: build BM25
build: An inverted index and BM25 scoring from scratch over a 25-document handbook, then a score on 30 labelled questions.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics"]
widget: keyword-search-bm25
sources:
  - Robertson and Zaragoza, The Probabilistic Relevance Framework: BM25 and Beyond | https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf | 2009
  - Apache Lucene 10.3.0, BM25Similarity | https://lucene.apache.org/core/10_3_0/core/org/apache/lucene/search/similarities/BM25Similarity.html | opened 2026-12-26
  - Elastic, Similarity settings | https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity | opened 2026-12-26
  - Elastic, Getting consistent scoring | https://www.elastic.co/docs/solutions/search/full-text/search-relevance/consistent-scoring | opened 2026-12-26
  - SQLite, FTS5 extension | https://www.sqlite.org/fts5.html | opened 2026-12-26
  - PostgreSQL 19, Controlling text search | https://www.postgresql.org/docs/current/textsearch-controls.html | opened 2026-12-26
  - Thakur et al., BEIR | https://arxiv.org/abs/2104.08663 | 2021
---

This lesson starts a project that grows through the whole module: answering questions from your own documents. A chat model has never read your handbook, so before it can answer, something has to find the right page. That something is search. You begin with the oldest kind that is still in daily use. It matches words, it needs no model, and it is called [[BM25|bm25]].

### The documents of this module

**Brindle Lockers does not exist.** We invented this parcel-locker company and wrote its handbook: 25 short documents, from "Refund policy" to "Roll back a release". It has the problems real handbooks have: product codes, two articles that are nearly the same, and two pairs where an old version was never deleted. We also wrote 30 questions and marked which document answers each. The questions were written before any search was run on them, and not changed after. Every number below is computed from these files by the code on this page.

## Predict

<predict-q id="p-repeat" kind="choice">

A customer searches for `refund`. One document says "refund" once. A second document, of the same length, says it 20 times. BM25, with its usual settings, scores both. How does the second score compare with the first?

- 20 times as high
- About 10 times as high
- <span data-correct>About 2 times as high</span>
- The same. BM25 only asks whether the word is there

<div slot="reveal">

**About 2 times.** For documents of average length, one mention earns 45% of what the word can give, and 20 mentions earn 94%. The first mention says "this document is about refunds". The twentieth says little more. You will write the line that does this.

</div>
</predict-q>

## Play

The box searches the handbook as you type. Under each result you see which word gave how many points. Three things to try:

1. Press **How long does a pickup code work?** The best document is not the one that answers it. Open both and find the word that decided.
2. Press **How large a refund can a support agent approve?** Two documents score exactly the same. Open them. Which one is out of date?
3. Press **The doors are frozen shut**. The handbook has an article called "Lockers in freezing weather". Is it in the list?

<bm25-box id="box" query="What does error E41 mean?"></bm25-box>

The player runs the same question one word at a time, with your settings.

<flow-player flow="bm25-query" input-from="#box" title="One question, one word at a time"></flow-player>

## The idea

You could answer a search with a loop: open every document, look for the words. That is `grep`, and it reads everything for every question. A search engine does the reading once and keeps an [[inverted index|inverted-index]]: a map from each word to the documents that hold it. It is the index at the back of a book.

<figure class="hand-note">
<svg viewBox="0 0 460 200" role="img" aria-label="An inverted index: the word e41 points to one document, the word refund points to two, and the word the points to 23 of 25. A question reads only the lists of its own words.">
  <text x="12" y="34" font-size="20">e41</text>
  <path class="ink" d="M84 28 L122 28 M112 21 L124 28 L112 35"/>
  <text x="134" y="34" font-size="18">error-e41 ×3</text>
  <text x="12" y="78" font-size="20">refund</text>
  <path class="ink" d="M84 72 L122 72 M112 65 L124 72 L112 79"/>
  <text x="134" y="78" font-size="18">refund-policy ×4, refund-policy-2024 ×4</text>
  <text x="12" y="122" font-size="20">the</text>
  <path class="ink" d="M84 116 L122 116 M112 109 L124 116 L112 123"/>
  <text x="134" y="122" font-size="18">23 of the 25 documents</text>
  <path class="ink hl" d="M10 134 Q150 141 320 133"/>
  <text x="12" y="170" font-size="17" class="soft">built once. a question reads only the lists of its own words.</text>
</svg>
</figure>

The list behind a word is its [[postings list|postings-list]]. The index finds the candidates. BM25 then puts them in order. For every word of the question, a document earns points, and the points are added up. Three rules decide how many.

**Rule 1: a rare word is worth more.** `e41` is in 1 of the 25 documents, `the` is in 23. Only one of them helps you choose. The weight of a word is its [[inverse document frequency|inverse-document-frequency]], or IDF. With N documents, of which n hold the word:

$$\text{idf} = \ln\left(1 + \frac{N - n + 0.5}{n + 0.5}\right)$$

`ln` is the natural logarithm: it turns multiplying into adding, so it grows slowly. By hand, for `e41`: (25 − 1 + 0.5) / (1 + 0.5) = 16.33, and ln(17.33) = **2.85**. For `the`: (25 − 23 + 0.5) / (23 + 0.5) = 0.106, and ln(1.106) = **0.10**. So `e41` is worth 28 times as much.

<predict-q id="p-idf" kind="choice">

The company writes 1,000 more documents. None of them mentions E41. What happens to the weight of `e41`?

- <span data-correct>It goes up</span>
- It stays the same, because the article did not change
- It goes down

<div slot="reveal">

**It goes up.** The word is now in 1 of 1,025 documents instead of 1 of 25, so it narrows the search further. This is worth remembering: a BM25 score depends on the whole collection. Add documents and every score moves, even for a document nobody touched. Never store a BM25 score or compare it with one from another index.

</div>
</predict-q>

**Rule 2: repeats count less and less.** This is [[saturation|term-saturation]]. With `count` mentions, a document of average length earns `count / (count + k1)` of the word's weight. The usual k1 is 1.2:

| Mentions | 1 | 2 | 3 | 5 | 20 | 100 |
|---|---|---|---|---|---|---|
| Share of the weight | 0.45 | 0.62 | 0.71 | 0.81 | 0.94 | 0.99 |

It climbs towards 1 and never reaches it. So one word, repeated for ever, cannot beat a document that matches several words of the question.

**Rule 3: a long document gets a small handicap.** A long text holds more words, so it matches more by accident. BM25 makes k1 larger for documents longer than average and smaller for short ones. The setting `b` says how strongly: 0 is not at all, 1 is in full proportion. The usual value is 0.75.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="The score of a document is the sum over the words of the question of idf, how rare the word is, times a share between 0 and 1 that grows with repeats and shrinks with length.">
  <text x="12" y="36" font-size="21">score = sum over the question's words of</text>
  <text x="60" y="82" font-size="24">idf</text>
  <text x="122" y="82" font-size="24">×</text>
  <text x="160" y="82" font-size="24">share (0 to 1)</text>
  <path class="ink hl" d="M56 92 Q78 97 104 91"/>
  <path class="ink hl" d="M158 92 Q240 98 318 91"/>
  <text x="36" y="120" font-size="16" class="soft">rare in the</text>
  <text x="36" y="140" font-size="16" class="soft">collection?</text>
  <text x="160" y="120" font-size="16" class="soft">repeated here? up, slowly</text>
  <text x="160" y="140" font-size="16" class="soft">long document? down a little</text>
</svg>
</figure>

That is all of BM25. There is no training and there are no learned numbers: two counts, a length and two settings.

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `TEXTS`, which maps each document's id to its title and text.

### Step 1: build the inverted index

<py-cell id="s1-index" title="Step 1 · word → documents" uses="handbook">
<script type="text/x-python" data-part="starter">
import re

def tokenize(text):
    # Letters and digits stay together, and so do parts joined by a hyphen: "BX-210" is one word.
    return re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)*", ____)      # the pattern knows only lower case

def build_postings(texts):
    postings = {}
    for doc_id, text in texts.items():
        for word in tokenize(text):
            entry = postings.setdefault(word, {})             # {doc id: how many times}
            entry[doc_id] = ____                              # one more than before
    return postings

postings = build_postings(TEXTS)
print(tokenize("Restart a BX-210 locker."))
print(len(postings), "different words")
for word in ("e41", "refund", "locker"):
    print(word, "->", postings.get(word))
</script>
<script type="text/x-python" data-part="solution">
import re

def tokenize(text):
    # Letters and digits stay together, and so do parts joined by a hyphen: "BX-210" is one word.
    return re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)*", text.lower())      # the pattern knows only lower case

def build_postings(texts):
    postings = {}
    for doc_id, text in texts.items():
        for word in tokenize(text):
            entry = postings.setdefault(word, {})             # {doc id: how many times}
            entry[doc_id] = entry.get(doc_id, 0) + 1          # one more than before
    return postings

postings = build_postings(TEXTS)
print(tokenize("Restart a BX-210 locker."))
print(len(postings), "different words")
for word in ("e41", "refund", "locker"):
    print(word, "->", postings.get(word))
</script>
<script type="text/x-python" data-part="check">
_t = tokenize("Restart a BX-210 locker.")
assert _t == ["restart", "a", "bx-210", "locker"], f"tokenize should give ['restart', 'a', 'bx-210', 'locker']. Yours gave {_t}. The pattern matches lower-case letters only, so capitals vanish unless you lower the text first: text.lower()."
_p = build_postings({"x": "door door latch", "y": "latch"})
assert _p.get("door") == {"x": 2}, f"In the text 'door door latch' the word door appears twice, so its entry should be {{'x': 2}}. Yours is {_p.get('door')}. Add 1 to what is already there: entry.get(doc_id, 0) + 1."
assert _p.get("latch") == {"x": 1, "y": 1}, f"latch is once in x and once in y. Yours is {_p.get('latch')}."
assert build_postings(TEXTS)["e41"] == {"error-e41": 3}, "Over the handbook, e41 should be in one document, three times."
</script>
<div data-hint>Lower the text before matching: <code>text.lower()</code>.</div>
<div data-hint><code>entry.get(doc_id, 0)</code> is the count so far, or 0 the first time. Add 1. A <code>KeyError</code> means you used <code>entry[doc_id] + 1</code>, and the first time there is nothing there.</div>
</py-cell>

392 different words, and a search for `e41` now opens one document instead of 25. The words here are whole words. A language model's tokens are something else: pieces chosen by its own [[tokenizer]].

### Step 2: weigh a word by how rare it is

<py-cell id="s2-idf" title="Step 2 · rare words weigh more" uses="handbook" needs="s1-index">
<script type="text/x-python" data-part="starter">
import math

def idf(word, postings, N):
    n = ____                                    # how many documents hold the word? 0 if none
    return math.log(1 + (N - n + 0.5) / (n + 0.5))

postings = build_postings(TEXTS)
for word in ("e41", "refund", "error", "parcel", "locker", "the"):
    print(f"{word:7} weight {idf(word, postings, len(TEXTS)):.2f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def idf(word, postings, N):
    n = len(postings.get(word, {}))             # how many documents hold the word? 0 if none
    return math.log(1 + (N - n + 0.5) / (n + 0.5))

postings = build_postings(TEXTS)
for word in ("e41", "refund", "error", "parcel", "locker", "the"):
    print(f"{word:7} weight {idf(word, postings, len(TEXTS)):.2f}")
</script>
<script type="text/x-python" data-part="check">
_p = build_postings(TEXTS)
try:
    _none = idf("bicycle", _p, 25)
except KeyError:
    raise AssertionError("A word that is in no document raised a KeyError. Questions are full of such words. Use postings.get(word, {}) so that a missing word has an empty list.")
_e = idf("e41", _p, 25)
assert abs(_e - 2.853) < 0.001, f"e41 is in 1 of 25 documents, so its weight should be about 2.853. Yours is {_e:.3f}. n is the number of DOCUMENTS, len(...) of the word's entry. Adding up the counts gives 3 for e41, because its article says it three times."
assert abs(idf("the", _p, 25) - 0.101) < 0.001, f"'the' is in 23 of 25 documents, so its weight should be about 0.101. Yours is {idf('the', _p, 25):.3f}."
</script>
<div data-hint>The entry of a word has one key per document. Count the keys.</div>
<div data-hint><code>len(postings.get(word, {}))</code></div>
</py-cell>

`locker` weighs 0.73. In another company's handbook it might be the most telling word. Here nearly half of the documents say it. The weight comes from your collection, not from the language.

### Step 3: repeats and length

<py-cell id="s3-share" title="Step 3 · the share a document earns">
<script type="text/x-python" data-part="starter">
def share(count, length, average, k1=1.2, b=0.75):
    relative = length / average                  # 1.0 for a document of average length
    handicap = (1 - b) + b * ____                # b = 0: always 1.   b = 1: the relative length itself
    return count / (count + ____)                # k1, made larger or smaller by the handicap

for count in (1, 2, 3, 5, 20, 100):
    print(f"{count:3} mentions, average length: {share(count, 44, 44):.2f}")
print(f"  2 mentions, half the length:  {share(2, 22, 44):.2f}")
print(f"  2 mentions, ten times as long: {share(2, 440, 44):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def share(count, length, average, k1=1.2, b=0.75):
    relative = length / average                  # 1.0 for a document of average length
    handicap = (1 - b) + b * relative            # b = 0: always 1.   b = 1: the relative length itself
    return count / (count + k1 * handicap)       # k1, made larger or smaller by the handicap

for count in (1, 2, 3, 5, 20, 100):
    print(f"{count:3} mentions, average length: {share(count, 44, 44):.2f}")
print(f"  2 mentions, half the length:  {share(2, 22, 44):.2f}")
print(f"  2 mentions, ten times as long: {share(2, 440, 44):.2f}")
</script>
<script type="text/x-python" data-part="check">
_a = share(1, 44, 44)
assert abs(_a - 1 / 2.2) < 1e-9, f"One mention at average length should earn 1 / (1 + 1.2) = 0.4545. Yours is {_a:.4f}. The second gap is k1 * handicap, and the handicap is 1 at average length."
_l = share(2, 440, 44)
assert _l < share(2, 44, 44), f"A document ten times as long should earn less for the same two mentions. Yours earns {_l:.3f} against {share(2, 44, 44):.3f}. The handicap has to use the relative length, and the relative length belongs below the line, multiplied by k1."
assert abs(_l - 2 / (2 + 1.2 * 7.75)) < 1e-9, f"For ten times the average length the handicap is 0.25 + 0.75 * 10 = 7.75, so the share is 2 / (2 + 1.2 * 7.75) = 0.177. Yours is {_l:.3f}."
assert abs(share(2, 440, 44, b=0) - share(2, 44, 44, b=0)) < 1e-9, "With b = 0 the length should not matter at all."
</script>
<div data-hint>The first gap is the variable from the line above it.</div>
<div data-hint>The second gap multiplies the two: <code>k1 * handicap</code>.</div>
</py-cell>

This is equation 3.15 of Robertson and Zaragoza's survey, the paper behind this lesson. `k1` also has a plain reading: at average length, it is the number of mentions that earns exactly half of the weight.

### Step 4: search, then count

Put the three together. Only documents that appear in some list get a score. The last lines ask all 30 labelled questions and count.

<catch-up id="eval-basics">

In this lesson: the examples are 30 questions, and the check is "the document we marked comes first". A second, softer check is "it is among the first three".

</catch-up>

<py-cell id="s4-search" title="Step 4 · search and score" uses="handbook" needs="s1-index,s2-idf,s3-share">
<script type="text/x-python" data-part="starter">
postings = build_postings(TEXTS)
lengths = {doc_id: len(tokenize(text)) for doc_id, text in TEXTS.items()}
average = sum(lengths.values()) / len(lengths)

def search(question):
    scores = {}
    for word in tokenize(question):
        for doc_id, count in ____.items():           # the word's list. A word in no document has none
            points = ____ * share(count, lengths[doc_id], average)
            scores[doc_id] = scores.get(doc_id, 0) + points
    return sorted(scores.items(), key=lambda pair: (-pair[1], pair[0]))     # best first, ties by id

for question in ("What does error E41 mean?", "How long does a pickup code work?"):
    print(question)
    for doc_id, score in search(question)[:3]:
        print(f"   {score:.2f}  {doc_id}")

show_board(scoreboard(lambda question: [doc_id for doc_id, score in search(question)]))
</script>
<script type="text/x-python" data-part="solution">
postings = build_postings(TEXTS)
lengths = {doc_id: len(tokenize(text)) for doc_id, text in TEXTS.items()}
average = sum(lengths.values()) / len(lengths)

def search(question):
    scores = {}
    for word in tokenize(question):
        for doc_id, count in postings.get(word, {}).items():     # the word's list. A word in no document has none
            points = idf(word, postings, len(TEXTS)) * share(count, lengths[doc_id], average)
            scores[doc_id] = scores.get(doc_id, 0) + points
    return sorted(scores.items(), key=lambda pair: (-pair[1], pair[0]))     # best first, ties by id

for question in ("What does error E41 mean?", "How long does a pickup code work?"):
    print(question)
    for doc_id, score in search(question)[:3]:
        print(f"   {score:.2f}  {doc_id}")

show_board(scoreboard(lambda question: [doc_id for doc_id, score in search(question)]))
</script>
<script type="text/x-python" data-part="check">
try:
    _r = search("What does error E41 mean?")
except KeyError as e:
    raise AssertionError(f"The word {e} is in no document, and postings[word] raises a KeyError for it. Use postings.get(word, {{}}).")
assert _r[0][0] == "error-e41", f"The first document for the E41 question should be error-e41. Yours is {_r[0][0]}."
assert abs(_r[0][1] - 3.69) < 0.01, f"error-e41 should score about 3.69. Yours scores {_r[0][1]:.2f}. The points of a word are idf(word, postings, len(TEXTS)) times the share. Without the idf every word counts the same."
_b = scoreboard(lambda q: [d for d, s in search(q)])
assert _b["all"] == (18, 25, 30), f"Over the 30 questions the right document should come first 18 times and be in the first three 25 times. Yours: {_b['all'][0]} and {_b['all'][1]}."
</script>
<div data-hint>The word's list is <code>postings.get(word, {})</code>. The empty dictionary is for words that no document holds.</div>
<div data-hint>The second gap is the word's weight from step 2: <code>idf(word, postings, len(TEXTS))</code>.</div>
</py-cell>

That is a search engine in about 20 lines. Read the board by kind of question.

- **The question uses the document's words:** 9 of 10 come first.
- **The question says it in other words:** 4 of 12.
- **Two documents look right and one is outdated or for the other product:** 5 of 8.

The one miss in the first group is "How long does a pickup code work?" The right article says a code *works* for 72 hours. To this index `work` and `works` are two words, and the other article mentions `code` once more. In "How large a refund…" old and new policy tie exactly: the two texts differ only in numbers that the question does not mention, and they have the same length, so they earn the same points. The right one comes first only because its id sorts first, so one of the 18 is luck.

Thirty questions that we wrote ourselves are a small set. They show where this search fails. They do not say how often it would fail for you.

## Break it

<break-it id="b1">

**Experiment 1: a tidier tokenizer.** A teammate finds digits in the index "messy" and keeps only letters: `[a-z]+`. Someone then types the code they see on the screen: `E17`.

<predict-q id="b1-p" kind="choice">

Which document comes first?

- "Error E17: no network"
- <span data-correct>"Error E41: door does not close"</span>
- None. The word is no longer in the index

<div slot="reveal">

Run it and see.

</div>
</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · letters only" uses="handbook,bm25">
<script type="text/x-python" data-part="starter">
import re

def letters_only(text):
    return re.findall(r"[a-z]+", text.lower())

good = build_index(TEXTS)
bad = build_index(TEXTS, letters_only)
print("E17 becomes", tokenize("E17"), "or", letters_only("E17"))

for name, index in (("letters and digits", good), ("letters only", bad)):
    print(name)
    for doc_id, score in search("E17", index)[:2]:
        print(f"   {score:.2f}  {doc_id}")
    show_board(scoreboard(lambda q: [doc_id for doc_id, _ in search(q, index)]))
</script>
</py-cell>

<div slot="why">

**The E41 article.** Both `E17` and `E41` became the word `e`. Now the two articles hold the same word, and the E41 article says it more often, so it wins 1.61 to 1.48. A technician with a dead network is told to clear the door latch.

Nothing failed. There was no error and no empty result, and the number of right answers fell from 18 to 15. The three lost questions all ask about a code or a product number, the questions keyword search is best at.

The tokenizer is where most keyword-search bugs live. Two rules follow. The question and the documents must go through the same tokenizer. And before you trust one, print what it does to your own part numbers, error codes and names.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: ask in your own words.** Someone writes: "My computer was taken from my bag on the train". The handbook has "Lost or stolen laptop".

<predict-q id="b2-p" kind="number" answer="2">

How many words of that sentence are in the laptop article? The article: "Lost or stolen laptop. Tell the security team at once, at any hour. They lock the laptop from a distance and end all your sessions. Then report the theft to the police and send the report number to the office manager. A replacement arrives in 2 days."

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · other words" uses="handbook,bm25">
<script type="text/x-python" data-part="starter">
index = build_index(TEXTS)
question = "My computer was taken from my bag on the train"
extra = ""              # then try:  extra = " laptop stolen"

ranking = [doc_id for doc_id, _ in search(question + extra, index)]
print("the laptop article is number", ranking.index("lost-laptop") + 1)
for doc_id in ranking[:2] + ["lost-laptop"]:
    print(f"   {doc_id}")
    for word, count, weight, part, points in explain(question + extra, doc_id, index):
        print(f"      {word:8} ×{count}  {weight:.2f} × {part:.2f} = {points:.2f}")
</script>
</py-cell>

<div slot="why">

**Two: `from` and `the`.** Neither is about laptops. The article is number 7, behind one on freezing weather that happens to say `on` twice.

This is the [[vocabulary mismatch|vocabulary-mismatch]], and no setting of k1 or b repairs it: BM25 can only weigh words that are there. Add ` laptop stolen` to the question and the article comes first with 3.71. So somebody has to supply those words. Search teams keep synonym lists, which must be written and maintained. The other way is to compare meanings instead of words, and that is [the next lesson](#/l/9-rag/semantic-search).

</div>
</break-it>

## In real models

What we expect to last:

- **An inverted index makes search cheap.** The question about E41 read 7 list entries. The handbook has 1,105 words in all, counting repeats.
- **BM25 needs no training and no GPU, and every score can be explained**, word by word. When a result is wrong you can see why.
- **It is hard to beat outside familiar ground.** The BEIR benchmark (2021) tested ten search systems on 18 datasets. Its authors found BM25 "to be a strong baseline for generalization". On MS MARCO, the dataset many of the neural systems had been trained on, BM25 trailed them by 7 to 18 points.
- **It is blind to meaning.** The same paper names the "lexical gap": such systems "are able to only retrieve documents containing keywords present within the query".

<right-now checked="2026-12-26">

**Where you will meet it.** Read in each product's documentation on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| Engine | What its docs say |
|---|---|
| Apache Lucene 10.3 | `BM25Similarity`, defaults k1 = 1.2 and b = 0.75. The word weight is the formula of step 2, with the added 1 |
| Elasticsearch | BM25 is the default similarity, with the same two defaults |
| SQLite FTS5 | A built-in `bm25()`. The two constants are "hard-coded at 1.2 and 0.75". It multiplies the result by −1, so the best match has the lowest number |
| PostgreSQL 19 | `ts_rank` and `ts_rank_cd` are not BM25: "the ranking functions do not use any global information". So they cannot know that a word is rare |

Sources: [Lucene](https://lucene.apache.org/core/10_3_0/core/org/apache/lucene/search/similarities/BM25Similarity.html) · [Elastic](https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity) · [SQLite](https://www.sqlite.org/fts5.html) · [PostgreSQL](https://www.postgresql.org/docs/current/textsearch-controls.html)

</right-now>

The full script of this lesson checks the code against one of these engines. It gives the 25 documents to SQLite's own `bm25()` and compares 281 scores with ours. We allowed for the known differences in the formula and left out words that are in half of the documents or more, where the two formulas part. The largest gap is smaller than 0.00000000000001.

**What to do with this as an engineer**

1. Start a document-search project with BM25. It costs an afternoon, and it is the [[baseline]] every later idea must beat.
2. Write 30 labelled questions before you tune anything, and group them by kind. The groups told us more than the total.
3. Test the tokenizer on your own codes and names first.
4. When two versions of a document exist, no scoring formula can know which is current. Delete the old one, or use its date.

## Go deeper

### Where the weight of a rare word comes from

IDF was not guessed. It comes from asking how much the presence of a word should change your belief that a document is relevant. Robertson and Zaragoza compare two chances: that a relevant document holds the word, and that a non-relevant one does. A word that is common in relevant documents and rare elsewhere is good evidence. Written as odds (the chance of yes divided by the chance of no) and put through a logarithm, evidence from separate words can be added. That is why BM25 is a sum.

At search time nobody has marked the relevant documents. So the model takes two shortcuts. It says "a relevant document holds the word half of the time", and it treats the whole collection as non-relevant, which is nearly true when few documents answer the question. What remains is their equation 3.3:

$$\ln\frac{N - n + 0.5}{n + 0.5}$$

The two halves keep the formula from dividing by zero or taking the logarithm of zero. This is the weight of step 2 without the added 1. Leave the 1 out and see what it was for.

<py-cell id="d1-negative" title="Exercise · the weight without the added 1" uses="handbook,bm25">
<script type="text/x-python" data-part="starter">
import math

index = build_index(TEXTS)
N = len(TEXTS)

def paper_idf(word, index):
    n = len(index["postings"].get(word, {}))
    if n == 0:
        return 0.0
    return ____                                     # equation 3.3, no added 1

def negative_words(index):
    return sorted(w for w in index["postings"] if ____)

print("the:", round(paper_idf("the", index), 2), "  e41:", round(paper_idf("e41", index), 2))
print("these words now cost a document points:", negative_words(index))

before = scoreboard(lambda q: [d for d, _ in search(q, index)])
supplied, idf = idf, paper_idf                      # search() now uses yours
after = scoreboard(lambda q: [d for d, _ in search(q, index)])
idf = supplied
print("right document first:", before["all"][0], "->", after["all"][0])
</script>
<script type="text/x-python" data-part="solution">
import math

index = build_index(TEXTS)
N = len(TEXTS)

def paper_idf(word, index):
    n = len(index["postings"].get(word, {}))
    if n == 0:
        return 0.0
    return math.log((N - n + 0.5) / (n + 0.5))      # equation 3.3, no added 1

def negative_words(index):
    return sorted(w for w in index["postings"] if paper_idf(w, index) < 0)

print("the:", round(paper_idf("the", index), 2), "  e41:", round(paper_idf("e41", index), 2))
print("these words now cost a document points:", negative_words(index))

before = scoreboard(lambda q: [d for d, _ in search(q, index)])
supplied, idf = idf, paper_idf                      # search() now uses yours
after = scoreboard(lambda q: [d for d, _ in search(q, index)])
idf = supplied
print("right document first:", before["all"][0], "->", after["all"][0])
</script>
<script type="text/x-python" data-part="check">
_the = paper_idf("the", index)
assert _the < 0, f"'the' is in 23 of 25 documents, so (25 - 23 + 0.5) / (23 + 0.5) is about 0.106, and the logarithm of a number below 1 is negative. Yours is {_the:.3f}. Did you keep the added 1?"
assert abs(_the + 2.241) < 0.001, f"The weight of 'the' should be about -2.241. Yours is {_the:.3f}. Use the natural logarithm, math.log."
_n = negative_words(index)
assert _n == ["a", "and", "for", "in", "the", "to"], f"Six words are in more than half of the documents and get a negative weight. Yours: {_n}. The test is paper_idf(w, index) < 0."
assert after["all"][0] == 15, f"With this weight the right document should come first 15 times. Yours: {after['all'][0]}."
</script>
<div data-hint>The formula: <code>math.log((N - n + 0.5) / (n + 0.5))</code>.</div>
<div data-hint>The second gap asks whether the weight is below zero: <code>paper_idf(w, index) &lt; 0</code>.</div>
</py-cell>

A word in more than half of the documents gets a negative weight. A document then loses points for containing `the`, and the right answers fall from 18 to 15. In a large English collection only a few words are that common. In a small or narrow one, your most important word can be: a handbook where most pages say `locker`. Lucene's added 1 keeps every weight above zero. If you compare two BM25 libraries and the scores differ, look here first.

### Why repeats level off

The paper's story is that a document is either about a topic or not, and that mentions are only evidence for it. The best that more mentions can do is make you sure. Once you are sure, further mentions add nothing. So the points of a word must approach a ceiling, and the ceiling is what you would give a document you *knew* was about the topic. The authors call this saturation and describe it: "any one term's contribution to the document score cannot exceed a saturation point". `count / (count + k1)` is about the simplest curve with that shape.

The older formula, TF-IDF, usually multiplies the weight by the count itself, or by 1 + its logarithm. Both keep growing for ever. A page that repeats one word 100 times can then beat one that matches the whole question.

Some versions multiply the share by (k1 + 1). Then a single mention at average length earns exactly the word's weight. The paper notes that this "does not affect the ranking produced", because every word gets the same factor. SQLite's scores have it and ours do not.

### Two reasons a document is long

Why not divide by length and be done? The paper gives two reasons for a long text. **Verbosity**: the author uses more words to say the same thing. Then repeats mean less, and dividing is right. **Scope**: the document covers more ground, like two documents glued together. Then the mentions are as meaningful as in a short text, and dividing is wrong. Real collections hold both, so `b` sits between: 1 for full normalisation, 0 for none.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="Two long documents. In the wordy one, repeats mean less, so divide by length. In the broad one, repeats mean as much as before, so do not. b sits between.">
  <text x="12" y="32" font-size="19">long because wordy</text>
  <path class="ink" d="M196 26 L234 26 M224 19 L236 26 L224 33"/>
  <text x="246" y="32" font-size="19">divide by length: b = 1</text>
  <text x="12" y="76" font-size="19">long because broad</text>
  <path class="ink" d="M196 70 L234 70 M224 63 L236 70 L224 77"/>
  <text x="246" y="76" font-size="19">do not divide: b = 0</text>
  <text x="12" y="122" font-size="19">you cannot tell which: b = 0.75</text>
  <path class="ink hl" d="M10 132 Q130 139 284 131"/>
</svg>
</figure>

Our handbook can hardly test this. Its shortest document has 37 words and its longest 51. The effect is large when a collection mixes tweets with manuals. Hold on to that for the next exercise.

### A setting that wins, and why you should not believe it

The survey says the model "provides no guidance" on k1 and b, and that experiments suggest 0.5 < b < 0.8 and 1.2 < k1 < 2 "in many circumstances". You have 30 labelled questions, so you could tune. Try b = 0. Before you believe the new total, list the questions whose first document changed.

<py-cell id="d2-changed" title="Exercise · which questions moved?" uses="handbook,bm25">
<script type="text/x-python" data-part="starter">
index = build_index(TEXTS)

def changed(search_a, search_b):
    """[(question id, first document of A, first document of B)] where the two differ."""
    rows = []
    for q in QUESTIONS:
        a = ____                                   # A's first document for this question
        b = search_b(q["text"])[0]
        if ____:
            rows.append((q["id"], a, b))
    return rows

usual = lambda question: [d for d, _ in search(question, index)]
flat = lambda question: [d for d, _ in search(question, index, b=0)]
print("b = 0.75:", scoreboard(usual)["all"], "   b = 0:", scoreboard(flat)["all"])
for row in changed(usual, flat):
    print(row)
print("words:", {d: index["lengths"][d] for d in ("on-call", "on-call-2025")})
</script>
<script type="text/x-python" data-part="solution">
index = build_index(TEXTS)

def changed(search_a, search_b):
    """[(question id, first document of A, first document of B)] where the two differ."""
    rows = []
    for q in QUESTIONS:
        a = search_a(q["text"])[0]                 # A's first document for this question
        b = search_b(q["text"])[0]
        if a != b:
            rows.append((q["id"], a, b))
    return rows

usual = lambda question: [d for d, _ in search(question, index)]
flat = lambda question: [d for d, _ in search(question, index, b=0)]
print("b = 0.75:", scoreboard(usual)["all"], "   b = 0:", scoreboard(flat)["all"])
for row in changed(usual, flat):
    print(row)
print("words:", {d: index["lengths"][d] for d in ("on-call", "on-call-2025")})
</script>
<script type="text/x-python" data-part="check">
_c = changed(usual, flat)
assert all(len(r) == 3 for r in _c), "Each row is (question id, A's first document, B's first document)."
assert len(_c) == 2, f"Two questions change their first document. Yours lists {len(_c)}. Keep a row only when a != b, and take [0], the first document, from both rankings."
assert _c == [("q26", "on-call-2025", "on-call"), ("q30", "on-call-2025", "on-call")], f"Expected q26 and q30, both from on-call-2025 to on-call. Yours: {_c}."
assert changed(usual, usual) == [], "Comparing a search with itself should give an empty list."
</script>
<div data-hint>The line for <code>b</code> shows the shape: call the search with the question's text, take the first id.</div>
<div data-hint>The test is <code>a != b</code>.</div>
</py-cell>

b = 0 gets 20 right instead of 18. Both extra questions are about one pair of documents: the current on-call page and the one from 2025. The current page has 51 words and the old one 42. With b = 0.75 the shorter page gets a small bonus, so the outdated one wins. With b = 0 it does not. That is all. The gain says nothing about length and relevance in general. It says that in our set the newer version happens to be longer. If the next edit makes a page shorter, the same setting loses.

Here is a second trap of the same kind. In the Play box you can switch off "rare words weigh more". On our 30 questions that also gives 20 right instead of 18, with one fewer in the first three (24 instead of 25). It is not evidence against IDF. With only 25 documents, "rare" is a poor guide: `on` is in only 7 of them and `until` in 5, so both look telling, by chance. A handful of questions cannot settle it, and we kept the usual formula rather than the one that won on our own small set.

You know this from flaky benchmarks: a total moved, so diff the cases. The habit costs one small function, and it is worth more than the tuning. The real repair for these two questions is the date, which every document here carries in `updated` and which BM25 never sees. [Metadata filtering](#/l/9-rag/metadata-filtering) builds that.

### What a search reads

The index holds 870 entries: pairs of a word and a document. The question about E41 touches 7 of them, in the lists of all its words together. "How long does a pickup code work?" touches 31, and 22 of those are the list of `a`, a word that can never add more than its weight, 0.15. Common words cost the most reading and give the least information.

Two answers exist. One is a stop list: drop such words from the index. It is simple, and it breaks a search for a band called The Who. The other is to keep them and read cleverly. Every word has a ceiling, its IDF. If the words read so far already put ten documents above what the remaining words could possibly give, a search for the top ten can stop early. Saturation makes this possible: without a ceiling, there would be no bound.

Updating is cheaper than it looks, too. A new document appends to the lists of its own words. But N, n and the average length have changed, so every score has changed. This is why the weights are computed at search time and only the counts are stored.

### When the index is split

A large index is cut into shards, each on its own machine. Then who knows N and n? Elastic's documentation: "By default, Elasticsearch makes each shard responsible for producing its own scores." Two copies of the same text on different shards can then score differently. The docs name too little data as one cause, and say the easiest fix for a small dataset is a single shard. For the rest there is `dfs_query_then_fetch`, which first asks every shard for its statistics and pays an extra round trip. <claim-tag kind="documented"></claim-tag>

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| A code or part number finds the wrong article | The tokenizer drops digits or splits at hyphens | Print `tokenize("BX-210")` with the engine's own settings |
| No result for a word you can see in the text | Question and documents use different tokenizers, or one side is not lower-cased | Tokenize both and compare |
| `work` does not find `works` | No [[stemming]] (cutting words to a common root) | Search both forms. SQLite's `porter` tokenizer does this for English |
| Best results come last | SQLite's `bm25()` is negative by design | Sort ascending |
| The same document scores differently every week | N, n and the average length moved | Expected. Compare ranks, never scores |
| An outdated page wins | Nothing in the score knows about dates | Look for pairs with the same title |
| Two libraries disagree | The added 1, the (k1 + 1) factor or the tokenizer | Score one word in one document by hand |

### Interview questions

**Why does BM25 beat plain word counting?** Three corrections: rare words weigh more, repeats level off, and length is allowed for. On this handbook, ranking by how often the question's words appear, and nothing else, puts the right document first 16 times instead of 18, and into the first three 18 times instead of 25.

**What do k1 and b do?** k1 sets how fast repeats stop counting: at average length, k1 mentions earn half of the weight. At k1 = 0 only presence counts. b sets how much length matters, from 0 to 1.

**A BM25 score is 7.3. Is that good?** Unknown. It depends on the question's words and on the whole collection. Scores order the results of one question in one index, and nothing else.

**Your search returns nothing for a perfectly clear question. What now?** Check the tokenizer first. If the words really are not in the documents, it is a vocabulary mismatch: add synonyms, index extra text such as likely questions, or add semantic search beside it.

**When would you choose BM25 over embeddings?** When people search with codes, names and exact phrases, when you must explain a result, or when you have no budget for a model. Often the answer is both, which [hybrid search](#/l/9-rag/hybrid-search) builds.

**A colleague tuned k1 and b on 30 questions and gained two. Do you ship it?** Ask which two. Here both came from one accident of length. Then ask for questions that were not used for tuning.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="rare words weigh more, repeats level off, long documents get a handicap">

Name the three rules that decide how many points a word gives a document in BM25.

<div slot="answer">

A rare word is worth more (IDF, from how many documents hold it). Repeats count less and less and approach a ceiling (k1). A document longer than average earns a little less for the same count (b).

</div>
</recall-q>
<recall-q id="r2">

What is in an inverted index, and why does a search not read every document?

<div slot="answer">

A map from each word to its postings list: the documents that hold it, with counts. A search reads only the lists of the question's own words. The E41 question read 7 entries.

</div>
</recall-q>
<recall-q id="r3">

The question says "computer taken" and the document says "laptop stolen". What does BM25 do, and which setting fixes it?

<div slot="answer">

It gives no points for those words, because they are not in the document. No setting fixes it: k1 and b only weigh words that match. You need synonyms, extra text in the index, or a search by meaning.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="robertson-zaragoza-bm25,lucene-bm25similarity,sqlite-fts5,postgres-text-search-ranking,elastic-consistent-scoring,beir-paper-2021"></res-list>
