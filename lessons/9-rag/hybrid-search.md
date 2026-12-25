---
id: 9-rag/hybrid-search
title: Better RAG 1: hybrid search
build: Join the results of BM25 and semantic search with reciprocal rank fusion, and check question by question what it gains and loses.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["embedding", "cosine-similarity", "python-zip-enumerate"]
widget: hybrid-search
sources:
  - Cormack, Clarke and Büttcher, Reciprocal Rank Fusion | https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf | 2009-07
  - Bruch, Gai and Ingber, An Analysis of Fusion Functions for Hybrid Retrieval | https://arxiv.org/abs/2210.11934 | 2023-05-04
  - Elasticsearch, Reciprocal rank fusion | https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion | opened 2026-12-26
  - Qdrant, Hybrid and multi-stage queries | https://qdrant.tech/documentation/concepts/hybrid-queries/ | opened 2026-12-26
  - OpenSearch, Introducing reciprocal rank fusion for hybrid search | https://opensearch.org/blog/introducing-reciprocal-rank-fusion-hybrid-search/ | 2025-02-12
  - Anthropic, Contextual Retrieval | https://www.anthropic.com/engineering/contextual-retrieval | 2024-09-19
---

You have two searches that fail on different questions. BM25 matches words and misses "frozen shut" when the page says "freezing". Search by meaning understands that, and stumbles on other questions. The obvious idea is to run both and join the two lists. In this lesson you build the most common way to do it, in about six lines. Then you measure it honestly, and the result is not "hybrid wins".

### What runs on this page

- **The documents** are the 25 of the invented Brindle Lockers handbook, with 30 labelled questions.
- **Both searches really run here.** BM25 counts words. The search by meaning compares recorded [[embeddings|embedding]] of all-MiniLM-L6-v2, a small open model, by cosine similarity.

## Predict

<predict-q id="p-second" kind="choice">

You join two rankings into one. Document X is first in one list and 20th in the other. Document Y is second in both. The usual method adds 1 / (60 + position) from each list. Who comes out on top?

- X. First place counts most
- <span data-correct>Y. Second twice beats first once</span>
- They tie

<div slot="reveal">

**Y.** It gets 1/62 + 1/62 = 0.0323. X gets 1/61 + 1/80 = 0.0289.

This method rewards agreement. That is its strength when one search is fooled alone, and its weakness when one search is right alone. You will meet both today.

</div>
</predict-q>

## Play

The box shows three lists for one question: words, meaning, and the two joined. Under them is the score over all 30 questions.

1. Start with "A driver left the company, how do we remove their access?". Where is the right page in each list?
2. Pick "The doors are frozen shut". One side has it first. What did joining do?
3. Change **k** from 60 to 1, then to 10. How much does the bottom table move?
4. Switch the search by meaning off. Does anything warn you?

<fusion-lab id="fl"></fusion-lab>

The player adds up the points for the question you picked.

<flow-player flow="fusion-steps" input-from="#fl" title="Two lists become one"></flow-player>

## The idea

[[Hybrid search|hybrid-search]] means running two different kinds of search on the same question and joining their results.

You cannot simply compare the scores. BM25 gives numbers such as 6.29 with no upper limit, and they depend on the words of the question. Cosine similarity never exceeds 1. A 6 on one side and a 0.6 on the other are in different units, like a latency and an error rate.

<catch-up id="cosine-similarity">

In this lesson: the search by meaning scores each document with one cosine between −1 and 1. The best score for our 30 questions lies between 0.15 and 0.78.

</catch-up>

[[Reciprocal rank fusion|reciprocal-rank-fusion]] (RRF) throws the scores away and keeps only the **positions**. Every list gives a document 1 / (k + position) points, with k = 60. Add the points of all lists, sort, done. A document that is missing from a list gets nothing from it.

By hand, with two lists of three:

| Document | List 1: a, b, c | List 2: c, a, d | Sum |
|---|---|---|---|
| a | 1/61 | 1/62 | **0.0325** |
| c | 1/63 | 1/61 | 0.0323 |
| b | 1/62 | not there | 0.0161 |
| d | not there | 1/63 | 0.0159 |

The two documents that both lists found are far ahead of the two found once. Being in both lists is worth about twice as much as being in one. The exact position matters much less.

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="Two lists. The scores are crossed out, the positions are kept. Each position gives 1 over 60 plus position. The points are added per document.">
  <text x="12" y="34" font-size="19">BM25: 6.3, 2.1, 0.8</text>
  <path class="ink no" d="M66 29 L172 24"/>
  <text x="12" y="70" font-size="19">cosine: 0.62, 0.31, 0.25</text>
  <path class="ink no" d="M78 65 L214 60"/>
  <text x="250" y="52" font-size="19">positions: 1, 2, 3</text>
  <path class="ink hl" d="M248 61 Q324 68 402 60"/>
  <text x="12" y="122" font-size="22">points = 1 / (60 + position)</text>
  <text x="12" y="160" font-size="18" class="soft">add them up per document. sort. that is all of it</text>
</svg>
</figure>

<predict-q id="p-gap" kind="choice">

With k = 60, how much more does position 1 earn than position 10, from one list?

- 10 times as much
- About twice as much
- <span data-correct>About 15% more</span>

<div slot="reveal">

**About 15%.** 1/61 = 0.0164 and 1/70 = 0.0143. With k = 0 it would be ten times. The 60 flattens the top, so that one list cannot decide alone.

</div>
</predict-q>

If you know quorum reads from databases, this feels familiar: agreement between replicas counts. The comparison breaks soon. Replicas hold the same data, so disagreement means a fault. Two searches are *meant* to disagree, and sometimes the lone voice is right.

## Code along

Already loaded: `by_words(question)` and `by_meaning(question)`. Each returns document ids, best first. BM25 returns only documents that share a word with the question. Meaning returns all 25.

### Step 1: fuse

<catch-up id="python-zip-enumerate">

In this lesson: `enumerate(ranking, start=1)` gives position 1 to the best document.

</catch-up>

<py-cell id="s1-fuse" title="Step 1 · reciprocal rank fusion" uses="handbook,bm25,handbook_vectors,two_searches">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
def fusion_scores(rankings, k=60):
    scores = {}
    for ranking in rankings:
        for position, doc_id in enumerate(ranking, start=1):
            scores[doc_id] = scores.get(doc_id, 0.0) + ____       # this list's points for this position
    return scores

def fuse(rankings, k=60):
    scores = fusion_scores(rankings, k)
    return sorted(scores, key=lambda doc_id: (____, doc_id))      # most points first; equal points: by id

two_lists = [["a", "b", "c"], ["c", "a", "d"]]
print({doc_id: round(points, 4) for doc_id, points in fusion_scores(two_lists).items()})
print(fuse(two_lists))
</script>
<script type="text/x-python" data-part="solution">
def fusion_scores(rankings, k=60):
    scores = {}
    for ranking in rankings:
        for position, doc_id in enumerate(ranking, start=1):
            scores[doc_id] = scores.get(doc_id, 0.0) + 1 / (k + position)       # this list's points for this position
    return scores

def fuse(rankings, k=60):
    scores = fusion_scores(rankings, k)
    return sorted(scores, key=lambda doc_id: (-scores[doc_id], doc_id))      # most points first; equal points: by id

two_lists = [["a", "b", "c"], ["c", "a", "d"]]
print({doc_id: round(points, 4) for doc_id, points in fusion_scores(two_lists).items()})
print(fuse(two_lists))
</script>
<script type="text/x-python" data-part="check">
_s = fusion_scores([["a", "b", "c"], ["c", "a", "d"]])
assert abs(_s["a"] - (1/61 + 1/62)) < 1e-12, f"a is first in one list and second in the other: 1/61 + 1/62 = 0.0325. Yours: {_s['a']:.4f}. The points are 1 / (k + position), and position starts at 1."
assert abs(fusion_scores([["a"]], k=1)["a"] - 0.5) < 1e-12, "With k = 1, position 1 earns 1/2. Use the k that was passed in, not the number 60."
_f = fuse([["a", "b", "c"], ["c", "a", "d"]])
assert _f != ["d", "b", "c", "a"], "You put the fewest points first. sorted goes from small to large, so sort by the negative: -scores[doc_id]."
assert _f == ["a", "c", "b", "d"], f"Expected a, c, b, d. Yours: {_f}. Sort by -scores[doc_id]."
</script>
<div data-hint>One list's points: <code>1 / (k + position)</code>.</div>
<div data-hint>To sort from high to low inside a tuple, use the negative: <code>-scores[doc_id]</code>.</div>
</py-cell>

### Step 2: the hybrid search

A real system does not ask each side for everything. It asks for the best 50 or 100, called the depth or window. Our collection is so small that 25 is everything.

<py-cell id="s2-hybrid" title="Step 2 · both searches, one list" uses="handbook,bm25,handbook_vectors,two_searches" needs="s1-fuse">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
def hybrid(question, k=60, depth=25):
    return fuse([____, ____], k)              # the first `depth` ids of each search

def show(question):
    words, meaning = by_words(question), by_meaning(question)
    print(question)
    for doc_id in hybrid(question)[:4]:
        place = words.index(doc_id) + 1 if doc_id in words else "-"
        print(f"   {doc_id:22} words {place:>2}   meaning {meaning.index(doc_id) + 1:>2}")

show("A driver left the company, how do we remove their access?")       # answer: courier-accounts
show("The doors are frozen shut")                                       # answer: freezing-weather
</script>
<script type="text/x-python" data-part="solution">
def hybrid(question, k=60, depth=25):
    return fuse([by_words(question)[:depth], by_meaning(question)[:depth]], k)              # the first `depth` ids of each search

def show(question):
    words, meaning = by_words(question), by_meaning(question)
    print(question)
    for doc_id in hybrid(question)[:4]:
        place = words.index(doc_id) + 1 if doc_id in words else "-"
        print(f"   {doc_id:22} words {place:>2}   meaning {meaning.index(doc_id) + 1:>2}")

show("A driver left the company, how do we remove their access?")       # answer: courier-accounts
show("The doors are frozen shut")                                       # answer: freezing-weather
</script>
<script type="text/x-python" data-part="check">
_q = "The doors are frozen shut"
assert isinstance(hybrid(_q), list), "hybrid should return the fused list of ids."
assert set(hybrid(_q, depth=1)) == {by_words(_q)[0], by_meaning(_q)[0]}, f"With depth=1 only the best of each search takes part. Yours: {hybrid(_q, depth=1)}. Cut both lists with [:depth]."
assert hybrid(_q)[:4] == ["restart-bx200", "restart-bx210", "rollback", "freezing-weather"], f"The first four should be restart-bx200, restart-bx210, rollback, freezing-weather. Yours: {hybrid(_q)[:4]}. Did you fuse one list from by_words and one from by_meaning?"
</script>
<div data-hint>Each search returns a list of ids. Cut it with <code>[:depth]</code>.</div>
<div data-hint><code>by_words(question)[:depth]</code> and the same for <code>by_meaning</code>.</div>
</py-cell>

The driver question gains on meaning: meaning alone had the courier page at 8, now it is at 2. BM25 alone had it first (1/61 + 1/68 = 0.0311). The page about erasing personal data is second in both lists (2/62 = 0.0323) and goes past it. The frozen doors lose: meaning had the right page **first**, and it is now fourth. BM25 found `doors` and `are` in a page about restarting lockers. In the page about freezing weather it found only `the`, and put it 15th. Three pages that both searches found mediocre went past the one page that one search was sure about.

### Step 3: count, then look at who moved

`scoreboard` counts how often the right document is first and in the first three. The second count divided by 30 is recall@3, which [Measuring 1](#/l/9-rag/retrieval-metrics) treats in full. Then list every question whose right document changed its position.

<py-cell id="s3-moved" title="Step 3 · what did fusion change?" uses="handbook,bm25,handbook_vectors,two_searches" needs="s1-fuse,s2-hybrid">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
def place(find, q):
    """Position of the right document: 1 is best. 99 if it is not returned."""
    ranking = find(q["text"])
    return ranking.index(q["answers"][0]) + 1 if q["answers"][0] in ranking else 99

def moved(find_a, find_b):
    """(better with B, worse with B), as lists of (question id, place with A, place with B)"""
    better, worse = [], []
    for q in QUESTIONS:
        a, b = place(find_a, q), place(find_b, q)
        if ____:                                   # B has it nearer the top
            better.append((q["id"], a, b))
        elif ____:
            worse.append((q["id"], a, b))
    return better, worse

for name, find in (("BM25", by_words), ("meaning", by_meaning), ("hybrid", hybrid)):
    first, three, n = scoreboard(find)["all"]
    five = sum(place(find, q) <= 5 for q in QUESTIONS)
    print(f"{name:8} first {first}   in three {three}   in five {five}   of {n}")

better, worse = moved(by_meaning, hybrid)
print("hybrid against meaning alone")
print("  better:", better)
print("  worse: ", worse)
</script>
<script type="text/x-python" data-part="solution">
def place(find, q):
    """Position of the right document: 1 is best. 99 if it is not returned."""
    ranking = find(q["text"])
    return ranking.index(q["answers"][0]) + 1 if q["answers"][0] in ranking else 99

def moved(find_a, find_b):
    """(better with B, worse with B), as lists of (question id, place with A, place with B)"""
    better, worse = [], []
    for q in QUESTIONS:
        a, b = place(find_a, q), place(find_b, q)
        if b < a:                                   # B has it nearer the top
            better.append((q["id"], a, b))
        elif b > a:
            worse.append((q["id"], a, b))
    return better, worse

for name, find in (("BM25", by_words), ("meaning", by_meaning), ("hybrid", hybrid)):
    first, three, n = scoreboard(find)["all"]
    five = sum(place(find, q) <= 5 for q in QUESTIONS)
    print(f"{name:8} first {first}   in three {three}   in five {five}   of {n}")

better, worse = moved(by_meaning, hybrid)
print("hybrid against meaning alone")
print("  better:", better)
print("  worse: ", worse)
</script>
<script type="text/x-python" data-part="check">
_b, _w = moved(by_meaning, hybrid)
assert ("q16", 1, 4) not in _b, "q16 went from place 1 to place 4. That is worse: a smaller place is better."
assert ("q16", 1, 4) in _w, f"q16 (the frozen doors) went from 1 to 4, so it belongs in the worse list. Yours: {_w}."
assert (len(_b), len(_w)) == (5, 4), f"Five questions get better and four get worse. Yours: {len(_b)} and {len(_w)}. Questions that did not move belong in neither list."
assert moved(hybrid, hybrid) == ([], []), "A search compared with itself moves nothing."
</script>
<div data-hint>Places are positions: 1 is better than 4, so better with B means <code>b &lt; a</code>.</div>
<div data-hint>The second test is <code>b &gt; a</code>. Equal places go nowhere.</div>
</py-cell>

| Right document, 30 questions | first | in the first 3 | in the first 5 |
|---|---|---|---|
| BM25 | 18 | 25 | 26 |
| Meaning | **23** | 27 | 28 |
| Hybrid | 21 | **29** | **30** |

Hybrid is not simply better. Against meaning alone, 5 questions improved and 4 got worse. It has the right page **first** less often, and it **loses** fewer of them. For all 30 questions the right page is now in the first five.

Why? For every one of the 30 questions, at least one side had the right page in its first three. Fusion rarely drops such a page. But it often lets a compromise overtake it.

<figure class="hand-note">
<svg viewBox="0 0 460 140" role="img" aria-label="Fusion: fewer right pages at the very top, 21 instead of 23; fewer lost ones, 30 of 30 in the first five instead of 28.">
  <text x="12" y="34" font-size="20">right page first:  23 → 21</text>
  <text x="290" y="34" font-size="17" class="soft">a compromise won</text>
  <text x="12" y="78" font-size="20">right page in five:  28 → 30</text>
  <path class="ink hl" d="M10 88 Q140 96 266 87"/>
  <text x="290" y="78" font-size="17" class="soft">nothing was lost</text>
  <text x="12" y="124" font-size="18">good for a reader of five pages, not for "top hit"</text>
</svg>
</figure>

All these gaps are one to three questions. That is too few to rank the methods in general. It is enough to see the *kind* of change, and the kind makes sense from the arithmetic.

## Break it

<break-it id="b1">

**Experiment 1: just add the scores.** Positions throw information away. A teammate adds the BM25 score and the cosine instead, one plus the other, and sorts.

<predict-q id="b1-p" kind="choice">

For how many of the 30 questions is the first document simply BM25's first document?

- About 5
- About 15
- <span data-correct>About 25</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · add the raw scores" uses="handbook,bm25,handbook_vectors,two_searches,fusion">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
def added(question):
    words, meaning = by_words.scores(question), by_meaning.scores(question)       # id -> score
    return best_first({doc_id: words.get(doc_id, 0) + meaning[doc_id] for doc_id in meaning})

for name, find in (("BM25", by_words), ("meaning", by_meaning)):
    best = [max(find.scores(q["text"]).values()) for q in QUESTIONS]
    print(f"{name:8} best score of a question: from {min(best):.2f} to {max(best):.2f}")

for name, find in (("BM25", by_words), ("added", added), ("meaning", by_meaning)):
    print(f"{name:8} (first, in three, questions):", scoreboard(find)["all"])
same = sum(added(q["text"])[0] == by_words(q["text"])[0] for q in QUESTIONS)
print("first document is BM25's first document:", same, "of 30")
</script>
</py-cell>

<div slot="why">

**25 of 30.** The best BM25 score of a question lies between 1.05 and 6.29, the best cosine between 0.15 and 0.78. In that sum the cosine is small change. You paid for two searches and mostly got one. The board says so: 20 first and 25 in the first three, close to BM25's 18 and 25.

No error, and the results look reasonable. The balance also shifts from question to question: every extra matching word adds to a BM25 score, while a cosine stays below 1. Either use positions, or bring both sides to the same range first. Go deeper does the second.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one side is down.** The embedding service times out. The code catches the error, logs a warning and returns an empty list, so that search "keeps working".

<predict-q id="b2-p" kind="number" answer="18">

How often is the right document first now, out of 30?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · an empty list" uses="handbook,bm25,handbook_vectors,two_searches,fusion">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
def meaning_service(question):
    try:
        raise TimeoutError("embedding service: no answer after 2 s")
    except TimeoutError:
        return []                            # "search keeps working"

broken = lambda question: fuse([by_words(question), meaning_service(question)])
healthy = lambda question: fuse([by_words(question), by_meaning(question)])

for name, find in (("healthy", healthy), ("broken", broken), ("BM25 alone", by_words)):
    print(f"{name:11}", scoreboard(find)["all"])
print("documents returned for the laptop question:", len(broken("My computer was taken from my bag on the train")))
</script>
</py-cell>

<div slot="why">

**18, exactly BM25 alone.** Fusing one list with nothing gives that list back. Results still come back for every question, 24 documents for the one about the laptop, so users see slightly worse answers and nobody sees a failure.

Falling back to one side is a good decision. Doing it silently is not. Record for every request how many documents each side returned, and alert when one side returns none for more than a few requests in a row. It is the same rule as for a cache that is always empty: the system works, and you are not running what you think you are running.

</div>
</break-it>

## In real models

What we expect to last:

- **Two searches that fail differently are worth joining.** Two that fail alike are not.
- **Positions are the safe common currency.** They need no tuning and no knowledge of either score.
- **Fusion is good at not losing documents and less good at the very top.** That suits a chat model that reads several pages, or a second step that sorts the few candidates again.
- **Measure all three.** Each side alone and both together, on the same questions.

The 2009 paper that introduced RRF joined the results of many search systems and found that it "almost invariably improved on the best of the combined results". With only two lists the picture is mixed, and not only in our small handbook. OpenSearch published nDCG@10, a score for the whole order of the first ten, on six public datasets (2025). RRF beat the better of its two sides on two of them, and fell below it on four. So test it on your own data.

<right-now checked="2026-12-26">

**In today's search engines.** Read in each product's documentation on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| Engine | What its docs say |
|---|---|
| Elasticsearch | `rank_constant` is our k and "Defaults to 60". `rank_window_size` is our depth and defaults to the number of results you ask for |
| Qdrant | k is "set to 2 by default", and positions start at 0, so the first place earns 1/2. That equals our formula with k = 1. It also has a second method that rescales scores |
| OpenSearch | The rank constant is "set to 60" by default |

So the same three letters with default settings are different formulas in two products. Anthropic's 2024 post on retrieval describes the same design, "using rank fusion techniques", and its example of what embeddings can miss is a search for "Error code TS-999".

Sources: [Elasticsearch](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion) · [Qdrant](https://qdrant.tech/documentation/concepts/hybrid-queries/) · [OpenSearch](https://opensearch.org/blog/introducing-reciprocal-rank-fusion-hybrid-search/) · [Anthropic](https://www.anthropic.com/engineering/contextual-retrieval)

</right-now>

**What to do with this as an engineer**

1. Score both searches alone first. If one is right wherever the other is, you do not need two.
2. Start with RRF at k = 60 and a depth well above what you return.
3. Send both searches at the same time, so that the wait is the slower one and not the sum.
4. Log which side found each result. You will need it at the first complaint.

## Go deeper

### Why the frozen page fell to fourth

Look at the arithmetic of a sure winner. The right page is first on one side and 15th on the other: 1/61 + 1/75 = 0.0297. The page about restarting a BX-200 is 1st and 4th: 1/61 + 1/64 = 0.0320.

When is a first place beaten by a document that is second in both lists? The rival has 2/62. The first place brings 1/61. The rest must come from the other list: 1/(60 + r) has to exceed 2/62 − 1/61 = 0.01586, so 60 + r must be below 63.03. **A document that is first on one side needs to be third or better on the other.** From fourth place down it loses to any document that is second twice.

For short lists there is an even simpler picture. When positions are small compared with 60, 1/(60 + r) is nearly a straight line, about (1/60) × (1 − r/60). Adding two such lines means adding positions. So with k = 60 and 25 documents, RRF nearly sorts by the **sum of the two positions**: 1 + 15 = 16 loses to 1 + 4 = 5, 2 + 3 = 5 and 4 + 5 = 9. That is exactly the order you saw.

### What k does, and what the paper says about 60

A small k makes the top steep: with k = 1 the first place earns 1/2, the second 1/3, the tenth 1/11. One confident list can then carry a document. A large k flattens everything, so agreement decides.

<py-cell id="d0-k" title="Try it · k and depth" uses="handbook,bm25,handbook_vectors,two_searches,fusion">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
def hybrid(question, k=60, depth=25):
    return fuse([by_words(question)[:depth], by_meaning(question)[:depth]], k)

for k in (1, 10, 60, 1000):
    print(f"k = {k:4}   ", scoreboard(lambda q: hybrid(q, k=k))["all"])
for depth in (3, 5, 10, 25):
    print(f"depth {depth:2}   ", scoreboard(lambda q: hybrid(q, depth=depth))["all"])

for k in (1, 60):
    ranking = hybrid("The doors are frozen shut", k=k)
    print(f"k = {k}: the frozen page is at", ranking.index("freezing-weather") + 1)
</script>
</py-cell>

From k = 1 to k = 1000 the right document is first 21 times. Only two questions change their position at all between k = 1 and k = 60. The frozen doors are one: the right page is third with k = 1 and fourth with k = 60. The paper saw the same calm: in its pilot, which joined 30 configurations of one engine, "k = 60 was near-optimal, but that the choice was not critical". The authors chose it there and never changed it.

A later paper disagrees for the case of one keyword search and one semantic search. Bruch and others (2023) "find RRF to be sensitive to its parameters" and report that a weighted sum of scores does better. So treat 60 as a sensible start with a known origin, and not as a law.

### Blending scores instead

The weighted sum works like this. First rescale each side for this question, so that its lowest score becomes 0 and its highest 1. This is called min-max scaling. Then mix: alpha × meaning + (1 − alpha) × words. With alpha = 1 you have meaning alone.

<py-cell id="d1-blend" title="Exercise · rescale, then mix" uses="handbook,bm25,handbook_vectors,two_searches,fusion">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
del min_max, blend          # yours to write
</script>
<script type="text/x-python" data-part="starter">
def min_max(scores):
    low, high = min(scores.values()), max(scores.values())
    if high == low:
        return {doc_id: 0.0 for doc_id in scores}
    return {doc_id: ____ for doc_id, s in scores.items()}       # lowest -> 0, highest -> 1

def blend(word_scores, meaning_scores, alpha):
    # A document that BM25 did not return shares no word with the question: its word score is 0.
    words = min_max({doc_id: word_scores.get(doc_id, 0.0) for doc_id in meaning_scores})
    meaning = min_max(meaning_scores)
    return best_first({doc_id: ____ for doc_id in meaning})

print(min_max({"a": 2.0, "b": 6.0, "c": 3.0}))
for alpha in (0, 0.2, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1):
    find = lambda q: blend(by_words.scores(q), by_meaning.scores(q), alpha)
    print(f"alpha {alpha:3}  ", scoreboard(find)["all"])
</script>
<script type="text/x-python" data-part="solution">
def min_max(scores):
    low, high = min(scores.values()), max(scores.values())
    if high == low:
        return {doc_id: 0.0 for doc_id in scores}
    return {doc_id: (s - low) / (high - low) for doc_id, s in scores.items()}       # lowest -> 0, highest -> 1

def blend(word_scores, meaning_scores, alpha):
    # A document that BM25 did not return shares no word with the question: its word score is 0.
    words = min_max({doc_id: word_scores.get(doc_id, 0.0) for doc_id in meaning_scores})
    meaning = min_max(meaning_scores)
    return best_first({doc_id: alpha * meaning[doc_id] + (1 - alpha) * words[doc_id] for doc_id in meaning})

print(min_max({"a": 2.0, "b": 6.0, "c": 3.0}))
for alpha in (0, 0.2, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1):
    find = lambda q: blend(by_words.scores(q), by_meaning.scores(q), alpha)
    print(f"alpha {alpha:3}  ", scoreboard(find)["all"])
</script>
<script type="text/x-python" data-part="check">
_m = min_max({"a": 2.0, "b": 6.0, "c": 3.0})
assert _m == {"a": 0.0, "b": 1.0, "c": 0.25}, f"2, 6 and 3 should become 0, 1 and 0.25. Yours: {_m}. Take off the lowest, then divide by the range: (s - low) / (high - low)."
_w, _s = {"x": 5.0}, {"x": 0.1, "y": 0.9, "z": 0.5}
assert blend(_w, _s, 1)[0] == "y", f"With alpha = 1 only meaning counts, so y comes first. Yours: {blend(_w, _s, 1)}. Is alpha on the meaning side?"
assert blend(_w, _s, 0)[0] == "x", f"With alpha = 0 only words count, so x comes first. Yours: {blend(_w, _s, 0)}. The word side is multiplied by (1 - alpha)."
assert blend({"x": 4.0, "y": 2.0}, {"x": 0.0, "y": 0.6, "z": 1.0}, 0.5) == ["y", "x", "z"], "Mix the rescaled numbers, words[doc_id] and meaning[doc_id], not the raw ones."
</script>
<div data-hint>The lowest score must give 0 and the highest 1: <code>(s - low) / (high - low)</code>.</div>
<div data-hint><code>alpha * meaning[doc_id] + (1 - alpha) * words[doc_id]</code></div>
</py-cell>

At alpha = 0.8 the blend has 23 first and 29 in the first three: as good as meaning at the top, and as good as RRF below it. It keeps how *sure* each side was. For the frozen doors, meaning gave the right page 0.62 and the runner-up 0.39, and a position cannot say that.

Before you ship 0.8, remember how it was found: we tried nine values on the same 30 questions we report. That is tuning on the test set. The honest version picks the weight on one half and scores the other.

<py-cell id="d2-halves" title="Try it · choose on one half, score the other" uses="handbook,bm25,handbook_vectors,two_searches,retrieval_metrics,fusion">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
def mrr(find, questions):                      # mean of 1 / position of the right document
    return mean(reciprocal_rank(find(q["text"]), q["answers"]) for q in questions)

def blended(alpha):
    return lambda q: blend(by_words.scores(q), by_meaning.scores(q), alpha)

rrf = lambda q: fuse([by_words(q), by_meaning(q)])
one, other = QUESTIONS[0::2], QUESTIONS[1::2]
for tune, test in ((one, other), (other, one)):
    best = max([i / 10 for i in range(11)], key=lambda alpha: mrr(blended(alpha), tune))
    print(f"chosen alpha {best}.  On the other 15:  blend {mrr(blended(best), test):.3f}   meaning {mrr(by_meaning, test):.3f}   RRF {mrr(rrf, test):.3f}")
</script>
</py-cell>

One half picks 0.9, and the blend then wins on the other half: 0.830 against 0.817 for meaning and 0.806 for RRF. The other half picks 0.8, and the blend loses: 0.844 against 0.869 and 0.856. With 15 questions a side, that is noise. The advantage at 0.8 does not survive the simplest test of it. Bruch and others say a blend needs "only a small set of training examples". Ours is smaller than small.

**So which one?** RRF when you have no labels: it has nothing to tune. A blend when you have many more labelled questions than we do and can check the weight on questions you did not tune on, and again whenever a model or an index changes. In OpenSearch's six datasets, its method that rescales scores was ahead of RRF on all six, by 3.86% on average.

### Say where a result came from

A user reports a strange first result. You need to know which side put it there. Return the reasons with the results.

<py-cell id="d3-reasons" title="Exercise · results with reasons" uses="handbook,bm25,handbook_vectors,two_searches,fusion">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
def fuse_with_reasons(rankings, k=60):
    """rankings is {search name: ids}. Returns (results, silent):
    results: [(id, points, {search name: position})], best first.   silent: names of searches that returned nothing."""
    points, places = {}, {}
    for name, ranking in rankings.items():
        for position, doc_id in enumerate(ranking, start=1):
            points[doc_id] = points.get(doc_id, 0.0) + 1 / (k + position)
            places.setdefault(doc_id, {})[____] = position
    order = sorted(points, key=lambda doc_id: (-points[doc_id], doc_id))
    silent = [name for name, ranking in rankings.items() if ____]
    return [(doc_id, points[doc_id], places[doc_id]) for doc_id in order], silent

question = "The doors are frozen shut"
results, silent = fuse_with_reasons({"words": by_words(question), "meaning": by_meaning(question)})
for doc_id, score, reasons in results[:4]:
    print(f"{score:.4f}  {doc_id:18} {reasons}")
print("silent:", silent)
print("silent when embeddings are down:", fuse_with_reasons({"words": by_words(question), "meaning": []})[1])
</script>
<script type="text/x-python" data-part="solution">
def fuse_with_reasons(rankings, k=60):
    """rankings is {search name: ids}. Returns (results, silent):
    results: [(id, points, {search name: position})], best first.   silent: names of searches that returned nothing."""
    points, places = {}, {}
    for name, ranking in rankings.items():
        for position, doc_id in enumerate(ranking, start=1):
            points[doc_id] = points.get(doc_id, 0.0) + 1 / (k + position)
            places.setdefault(doc_id, {})[name] = position
    order = sorted(points, key=lambda doc_id: (-points[doc_id], doc_id))
    silent = [name for name, ranking in rankings.items() if not ranking]
    return [(doc_id, points[doc_id], places[doc_id]) for doc_id in order], silent

question = "The doors are frozen shut"
results, silent = fuse_with_reasons({"words": by_words(question), "meaning": by_meaning(question)})
for doc_id, score, reasons in results[:4]:
    print(f"{score:.4f}  {doc_id:18} {reasons}")
print("silent:", silent)
print("silent when embeddings are down:", fuse_with_reasons({"words": by_words(question), "meaning": []})[1])
</script>
<script type="text/x-python" data-part="check">
_r, _s = fuse_with_reasons({"words": ["a", "b"], "meaning": ["b"]})
assert [x[0] for x in _r] == ["b", "a"], f"b is in both lists, so it comes first. Yours: {[x[0] for x in _r]}."
assert _r[0][2] == {"words": 2, "meaning": 1}, f"b is second by words and first by meaning, so its reasons are {{'words': 2, 'meaning': 1}}. Yours: {_r[0][2]}. The key is the search's name."
assert _s == [], f"Both searches returned something, so nothing is silent. Yours: {_s}."
_e = fuse_with_reasons({"words": ["a"], "meaning": []})[1]
assert _e == ["meaning"], f"meaning returned an empty list, so it is silent. Yours: {_e}. An empty list is false: use not ranking."
</script>
<div data-hint>Each document keeps a small dict: search name to position. The first gap is the key.</div>
<div data-hint>A search is silent when its list is empty: <code>not ranking</code>.</div>
</py-cell>

Now the frozen doors explain themselves: `restart-bx200` came from words 1 and meaning 4. And the outage of experiment 2 becomes a counter you can alert on.

### Three ways to vote twice

RRF trusts that its lists are independent opinions. Break that and it goes wrong quietly.

**The same search twice.** Someone adds a second keyword index, with slightly different settings, as a third list. Counted in the extreme case, BM25 twice and meaning once, the right document is first 18 times instead of 21, exactly as often as with BM25 alone. Two near copies outvote the third. Join searches that fail on different questions, or give them weights.

**Ids that do not match.** One index stores `error-e41` and the other `doc/error-e41`. Nothing ever meets, so no document collects points twice and the fused list simply alternates between the two sides. We tried it: 19 first and 29 in the first three. That looks healthy, and every page appears twice further down. Check that some ids are found by both sides.

**Pieces and pages.** Real systems cut pages into pieces before they index them. If one page has four pieces in a list, it fills four places. Decide what the unit is, keep the best piece of each page, and fuse after that.

<figure class="hand-note">
<svg viewBox="0 0 460 126" role="img" aria-label="Crossed out: fuse BM25, BM25 with other settings, and meaning. Two near copies outvote the third. Right: fuse searches that fail on different questions.">
  <text x="12" y="36" font-size="19">fuse( BM25, BM25 again, meaning )</text>
  <path class="ink no" d="M8 31 L306 24"/>
  <text x="322" y="36" font-size="16" class="soft">two copies outvote one</text>
  <text x="12" y="82" font-size="19">fuse( words, meaning )</text>
  <path class="ink hl" d="M10 91 Q110 98 206 90"/>
  <text x="222" y="82" font-size="16" class="soft">they fail on different questions</text>
  <text x="12" y="116" font-size="16" class="soft">check that some ids are found by both</text>
</svg>
</figure>

### What fusion cannot do

It cannot find a document that neither side returned. It cannot know that a page is outdated: our two on-call pages remain neighbours. And it cannot see that nothing fits. "Who won the football match yesterday?" gets a fused list like any other, and its points look the same as those of a good answer, because points come from positions. **An RRF score says nothing about quality**, so a cutoff on it is meaningless. If you want to refuse weak results, look at the original scores.

### What it costs

You run two searches, keep two indexes in step, and update both when a page changes. The waiting time is the slower of the two when they run side by side. Fusion itself is a loop over two short lists.

The gain is a candidate list that misses less. What it does not give is a good first place. The usual next step is a careful model that reads the question together with each of the candidates and puts them in order. That is [reranking](#/l/9-rag/reranking), and it can only choose from what fusion hands it: here, the right page in the first five for 30 of 30 questions.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Hybrid gives the same results as BM25 | Raw scores were added, or the other side returns nothing | Count how often the first result equals each side's first |
| The same page twice in the results | Ids differ between the two indexes | Print the ids of both lists side by side |
| Worse than before after adding a third search | It resembles one you had | Compare which questions each search gets wrong |
| A different order than in another engine | Another k, or positions that start at 0 | Compute one document by hand in both |
| A relevant page is missing from the end | The depth is too small: cut before fusing | Raise the depth and compare |
| Order changes between identical requests | Equal points in no fixed order | Break ties by id |
| A cutoff on the fused score drops good results | RRF points measure positions, not quality | Use the original scores for that decision |

### Interview questions

**Why not just use embeddings?** Test it. In our set meaning alone had the right page first more often than hybrid did. But it lost pages that keyword search found easily, and joining brought those back. Codes, names and part numbers are where keyword search earns its place.

**Explain RRF in one minute.** Each search gives a document 1 / (k + position). Add these over the searches and sort. It ignores scores, so the units do not matter, and k = 60 keeps one list from deciding alone.

**When does RRF make results worse?** When one side is right and sure and the other is noise. The noise still votes. Then a document that both sides find mediocre overtakes the right one.

**RRF or a weighted sum?** RRF without labels. A weighted sum of rescaled scores with labels, tuned on some questions and checked on others.

**Hybrid improved recall@5 from 28 to 30 out of 30. Ship it?** Look at the two questions, and at what got worse. Then weigh the cost of a second index. Two questions of 30 are a hint and not proof.

**How would you monitor it?** Results returned by each side, how often each side's first result survives, the share of results found by both, and the time of each side.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="1/(60 + position) from each list, added">

How does reciprocal rank fusion score a document, and what does it ignore?

<div slot="answer">

Each list gives 1 / (k + position), usually with k = 60. The points are added per document. It ignores the scores of both searches, so their different units do not matter.

</div>
</recall-q>
<recall-q id="r2">

One search has the right page first, and after fusion it is fourth. How can that be?

<div slot="answer">

The other search had it far down. Pages with a middling place in both lists collect more points than one first place and one bad place. With k = 60, a first place needs to be third or better on the other side to beat a page that is second twice.

</div>
</recall-q>
<recall-q id="r3">

What happens to hybrid search when the embedding service is down and the code returns an empty list?

<div slot="answer">

It quietly becomes keyword search: full pages of results, no error, lower quality. Log how many results each side returns, and alert when one side is silent.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="cormack-rrf-2009,bruch-fusion-functions,elastic-rrf-docs,qdrant-hybrid-queries,opensearch-rrf-blog,anthropic-contextual-retrieval"></res-list>
