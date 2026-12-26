---
id: 9-rag/reranking
title: Better RAG 2: reranking
build: Let a careful model put the first results of a fast search in order, measure the gain on held-out questions, and choose how deep to go from the time it takes.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["cosine-similarity", "python-slicing"]
widget: reranking
sources:
  - Nogueira and Cho, Passage Re-ranking with BERT | https://arxiv.org/abs/1901.04085 | 2019-01-13, revised 2020-04-14
  - Jacob et al., Drowning in Documents: Consequences of Scaling Reranker Inference | https://arxiv.org/abs/2411.11767 | 2024-11-18, revised 2025-07-11
  - The model's page, cross-encoder/ms-marco-MiniLM-L6-v2 | https://huggingface.co/cross-encoder/ms-marco-MiniLM-L6-v2 | opened 2026-12-26
  - Sentence Transformers, Retrieve and re-rank | https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html | opened 2026-12-26
  - Cohere, Best practices for using Rerank | https://docs.cohere.com/docs/reranking-best-practices | opened 2026-12-26
  - Elastic, Semantic reranking | https://www.elastic.co/docs/solutions/search/ranking/semantic-reranking | opened 2026-12-26
  - Anthropic, Contextual Retrieval | https://www.anthropic.com/engineering/contextual-retrieval | 2024-09-19
---

[Hybrid search](#/l/9-rag/hybrid-search) loses few pages, but the best one is not always first: it may be third or eighth. A slower model can fix that order. It reads the question and a passage *together*, and it is too slow to read everything. So you let it read only the first few. In this lesson you build that second stage, measure what it gains, and pay for it in milliseconds.

### What runs on this page

- **The library** has 82 pieces of the invented Brindle Lockers handbook: short documents, and two long ones cut into sections.
- **The questions** are ours. We wrote 32 for practice and 32 held out, before any search saw them. We chose every setting on practice and wrote it down. Then we opened the held-out scores, once.
- **Two models are recorded.** One gives the embeddings, all-MiniLM-L6-v2. The other is the careful one, ms-marco-MiniLM-L-6-v2, a small open model. Python in the browser cannot run them, so every question was scored with every piece on a server. BM25 and your code really run here.

## Predict

<predict-q id="p-million" kind="choice">

The careful model needs about 5 milliseconds to read one question with one piece. Your library has a million pieces. How long does one question take if the model reads them all, on that machine?

- About 5 seconds
- About a minute
- <span data-correct>About an hour and a half</span>

<div slot="reveal">

**About an hour and a half.** 1,000,000 × 5.3 ms = 5,300 seconds, or 89 minutes. For *one* question. The next question starts from zero, because the question is part of what the model reads. So a fast search has to choose what is worth reading.

</div>
</predict-q>

## Play

On the left is hybrid search. On the right, the careful model has put the first few in order.

1. Start with the question about the kid with a fever. Where was the right piece, and where is it now?
2. Pick "The driver put it in the wrong box…". Raise the number of pieces reranked. When does the right piece move?
3. Look at the scores for that question, and then for "Who answers on extension 35?".
4. Pick a question that no piece answers. Does the box look any different?

<rerank-lab id="rl"></rerank-lab>

The player follows a few pieces through both stages.

<flow-player flow="rerank-steps" input-from="#rl" title="Read together, then sort"></flow-player>

## The idea

An embedding squeezes a text into one list of numbers before anyone has asked anything. That makes search cheap and loses detail. A [[cross-encoder]] gets the question and the text as one input, so every word of one can be compared with every word of the other. Out comes one number: how well they fit.

[[Reranking|reranking]] uses both, in two stages:

1. A fast search orders the whole library and hands over the first N [[candidates|candidate-pool]]. N is the **depth**.
2. The cross-encoder scores those N. Sort them by that score, and keep the best few for the prompt, say 5.

<figure class="hand-note">
<svg viewBox="0 0 460 172" role="img" aria-label="82 pieces go through a fast search. The first 10 go to a careful model. The best 5 go into the prompt. What the fast search leaves out never comes back.">
  <text x="12" y="40" font-size="21">82 pieces</text>
  <path class="ink" d="M104 34 L142 34 M132 27 L144 34 L132 41"/>
  <text x="154" y="40" font-size="21">first 10</text>
  <path class="ink" d="M234 34 L272 34 M262 27 L274 34 L262 41"/>
  <text x="284" y="40" font-size="21">best 5</text>
  <path class="ink" d="M350 34 L382 34 M372 27 L384 34 L372 41"/>
  <text x="392" y="40" font-size="19">prompt</text>
  <text x="84" y="70" font-size="16" class="soft">fast: all</text>
  <text x="214" y="70" font-size="16" class="soft">careful: 10</text>
  <text x="12" y="118" font-size="20">stage 1 must not miss it</text>
  <path class="ink hl" d="M10 127 Q110 134 216 126"/>
  <text x="12" y="156" font-size="18" class="soft">stage 2 only reorders. it cannot bring a piece back</text>
</svg>
</figure>

You know this shape from code review: a linter looks at every file, and a person reads the few that matter. The comparison breaks at one point. A person says "none of these". A reranker always puts something first.

<predict-q id="p-readings" kind="number" answer="500">

Ten questions arrive. The depth is 50. How many times does the cross-encoder read a question with a piece?

<div slot="reveal">

**500.** 10 × 50. The embedding model reads only the 10 questions: its work on the pieces was done once, in advance.

</div>
</predict-q>

## Code along

Already loaded: `first_search(question)` returns all 82 ids, best first: BM25 and embeddings, joined by position. `cross_encoder(question, ids)` returns one recorded score per id.

### Step 1: rerank

<catch-up id="python-slicing">

In this lesson: `candidates[:depth]` is what the careful model reads, and `candidates[depth:]` is the rest, in its old order.

</catch-up>

<py-cell id="s1-rerank" title="Step 1 · two stages" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rerank">
<script type="text/x-python" data-part="setup">
del rerank          # yours to write
</script>
<script type="text/x-python" data-part="starter">
def rerank(question, candidates, score, depth):
    head, tail = ____, candidates[depth:]
    points = dict(zip(head, score(question, head)))        # one reading per piece in head
    return sorted(head, key=lambda i: ____) + tail         # highest score first

question = "My kid has a fever, do I still get my salary if I stay with them?"
before = first_search(question)
after = rerank(question, before, cross_encoder, depth=10)
for i in after[:3]:
    print(f"{cross_encoder(question, [i])[0]:7.2f}   was at {before.index(i) + 1}   {PIECES[i][:64]!r}")
</script>
<script type="text/x-python" data-part="solution">
def rerank(question, candidates, score, depth):
    head, tail = candidates[:depth], candidates[depth:]
    points = dict(zip(head, score(question, head)))        # one reading per piece in head
    return sorted(head, key=lambda i: -points[i]) + tail         # highest score first

question = "My kid has a fever, do I still get my salary if I stay with them?"
before = first_search(question)
after = rerank(question, before, cross_encoder, depth=10)
for i in after[:3]:
    print(f"{cross_encoder(question, [i])[0]:7.2f}   was at {before.index(i) + 1}   {PIECES[i][:64]!r}")
</script>
<script type="text/x-python" data-part="check">
_read = []
def _score(q, ids):
    _read.extend(ids)
    return [{"a": 1, "b": 5, "c": 3, "d": 9}[i] for i in ids]
_r = rerank("q", ["a", "b", "c", "d"], _score, 3)
assert "d" not in _read, f"With depth 3 the model may read only a, b and c. It read {_read}. Reading everything is what we cannot afford: head is candidates[:depth]."
assert _r != ["a", "c", "b", "d"], "You put the lowest score first. sorted goes from small to large, so use the negative: -points[i]."
assert _r == ["b", "c", "a", "d"], f"Scores a 1, b 5, c 3 should give b, c, a, and d stays behind. Yours: {_r}."
assert rerank("q", ["a", "b"], lambda q, ids: [2 for _ in ids], 2) == ["a", "b"], "Equal scores should keep the old order. Sort by the score alone."
</script>
<div data-hint>The first <code>depth</code> entries of a list: <code>candidates[:depth]</code>.</div>
<div data-hint>To sort from high to low, use the negative of the score: <code>-points[i]</code>.</div>
</py-cell>

The section on caring for someone was seventh, behind sick leave and annual leave. Now it is first. It shares almost no word with the question.

Its score is −9.22, though, and the next two are close behind. Keep that in mind for experiment 2.

### Step 2: measure, and see who moved

One good example proves nothing. `report` returns the [[MRR|mrr]] (one divided by the place of the right piece, averaged), and how often that piece is first and in the first five. We use the 24 held-out questions that ask for one fact.

<py-cell id="s2-moved" title="Step 2 · every depth, held-out questions" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rerank" needs="s1-rerank">
<script type="text/x-python" data-part="starter">
held = ONE["held"]

def reranked(depth):
    return lambda question: rerank(question, first_search(question), cross_encoder, depth)

def moved(find_a, find_b, questions):
    """(better with B, worse with B), as lists of (question id, place with A, place with B)"""
    better, worse = [], []
    for q in questions:
        a, b = place(find_a(q["text"]), q), place(find_b(q["text"]), q)      # 1 is the best place
        if ____:
            better.append((q["id"], a, b))
        elif ____:
            worse.append((q["id"], a, b))
    return better, worse

print("first search ", report(first_search, held))
for depth in (5, 10, 20, 50, 82):
    print(f"rerank {depth:2}    ", report(reranked(depth), held))
better, worse = moved(first_search, reranked(82), held)
print("better:", better)
print("worse: ", worse)
</script>
<script type="text/x-python" data-part="solution">
held = ONE["held"]

def reranked(depth):
    return lambda question: rerank(question, first_search(question), cross_encoder, depth)

def moved(find_a, find_b, questions):
    """(better with B, worse with B), as lists of (question id, place with A, place with B)"""
    better, worse = [], []
    for q in questions:
        a, b = place(find_a(q["text"]), q), place(find_b(q["text"]), q)      # 1 is the best place
        if b < a:
            better.append((q["id"], a, b))
        elif b > a:
            worse.append((q["id"], a, b))
    return better, worse

print("first search ", report(first_search, held))
for depth in (5, 10, 20, 50, 82):
    print(f"rerank {depth:2}    ", report(reranked(depth), held))
better, worse = moved(first_search, reranked(82), held)
print("better:", better)
print("worse: ", worse)
</script>
<script type="text/x-python" data-part="check">
_b, _w = moved(first_search, reranked(82), ONE["held"])
assert ("he1", 7, 1) not in _w, "he1 went from place 7 to place 1. That is better: a smaller place is nearer the top."
assert ("he1", 7, 1) in _b, f"he1 (the fever) went from 7 to 1, so it belongs in better. Yours: {_b}."
assert (len(_b), len(_w)) == (7, 2), f"Seven questions get better and two get worse. Yours: {len(_b)} and {len(_w)}. A question that did not move belongs in neither list."
</script>
<div data-hint>Better with B means a smaller place with B: <code>b &lt; a</code>.</div>
<div data-hint>The second test is <code>b &gt; a</code>.</div>
</py-cell>

| 24 held-out questions | MRR | first | in 5 |
|---|---|---|---|
| BM25 | 0.702 | 15 | 19 |
| Embeddings | 0.670 | 14 | 18 |
| Both joined (first search) | 0.774 | 17 | 20 |
| Reranked, depth 10 | **0.876** | **19** | 23 |
| Reranked, depth 50 | 0.875 | 18 | **24** |

On these 24 questions the reranker helps, mostly by lifting pieces into the first five: 20 becomes 24 of 24. It hardly changes how often the right piece is *first*: 17 becomes 18.

And here is what a sales page would leave out. On our 24 **practice** questions the gain was smaller, from 0.751 to 0.787 at depth 50. Embeddings alone had 0.813 there. In the eight practice questions in everyday words, embeddings put the right piece at place 1 five times and the reranker once. A reranker is a different judge, not a better one by nature. Measure it.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 176" role="img" aria-label="MRR before and after reranking at depth 50. Held out: 0.774 to 0.875. Practice: 0.751 to 0.787, where embeddings alone had 0.813.">
  <text x="12" y="32" font-size="19">MRR, depth 50</text>
  <text x="12" y="70" font-size="19">held out: .774 → .875</text>
  <path class="ink hl" d="M10 79 Q100 86 206 78"/>
  <text x="12" y="112" font-size="19">practice: .751 → .787</text>
  <text x="12" y="138" font-size="16" class="soft">embeddings alone: .813</text>
  <text x="12" y="166" font-size="16" class="soft">24 questions each. small</text>
</svg>
</figure>

### Step 3: how deep can you afford to go?

The recorder also timed the cross-encoder: the time for a whole batch of 5 to 82 pieces, nine times each, on two rented servers of the same type that turned out to have different processors. `batch_ms(n, machine)` gives the median, the middle one of the nine.

<py-cell id="s3-budget" title="Step 3 · depth from a time budget" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rerank">
<script type="text/x-python" data-part="starter">
DEPTHS = (5, 10, 20, 50, 82)

def deepest(budget_ms, machine):
    """The largest depth whose batch fits in the budget. 0 when none does."""
    return max((n for n in DEPTHS if ____), default=0)

for machine in ("practice", "held"):               # the machines of the two recordings
    print(machine, {n: round(batch_ms(n, machine)) for n in DEPTHS}, "ms")
    print("   embedding the question:", round(batch_ms("embed the question", machine), 1), "ms")
    print("   in 100 ms:", deepest(100, machine), "  in 300 ms:", deepest(300, machine))
</script>
<script type="text/x-python" data-part="solution">
DEPTHS = (5, 10, 20, 50, 82)

def deepest(budget_ms, machine):
    """The largest depth whose batch fits in the budget. 0 when none does."""
    return max((n for n in DEPTHS if batch_ms(n, machine) <= budget_ms), default=0)

for machine in ("practice", "held"):               # the machines of the two recordings
    print(machine, {n: round(batch_ms(n, machine)) for n in DEPTHS}, "ms")
    print("   embedding the question:", round(batch_ms("embed the question", machine), 1), "ms")
    print("   in 100 ms:", deepest(100, machine), "  in 300 ms:", deepest(300, machine))
</script>
<script type="text/x-python" data-part="check">
assert deepest(100, "practice") != 82, "82 pieces take 470 ms on this machine. The test should compare the time of the batch with the budget: batch_ms(n, machine) <= budget_ms."
assert deepest(100, "practice") == 20, f"On the first machine 20 pieces take 93 ms and 50 take 267. In 100 ms you can afford 20. Yours: {deepest(100, 'practice')}."
assert deepest(100, "held") == 10, f"The second machine is slower: 20 pieces take 177 ms. Yours: {deepest(100, 'held')}. Pass the machine on to batch_ms."
assert deepest(1, "held") == 0, "Nothing fits in 1 ms, so the answer is 0."
</script>
<div data-hint>Compare the time of a batch of <code>n</code> with <code>budget_ms</code>.</div>
<div data-hint><code>batch_ms(n, machine) &lt;= budget_ms</code></div>
</py-cell>

Embedding the question takes 2 to 3 ms. Reranking 50 pieces takes 267 ms on one machine and 489 on the other. It is now the slowest part of the search by far, and its time grows with every piece you add. In 100 ms you get 20 pieces on one server and 10 on the other. So measure on the machine you will use.

## Break it

<break-it id="b1">

**Experiment 1: too shallow.** For "The driver put it in the wrong box, I can see it on the picture", the first search has the right piece at place 42. You rerank the first 20.

<predict-q id="b1-p" kind="number" answer="42">

At which place is the right piece after reranking?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · below the depth" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rerank">
<script type="text/x-python" data-part="starter">
box = next(q for q in ASKS if q["id"] == "he4")
for depth in (5, 10, 20, 50, 82):
    print(f"depth {depth:2}: place", place(reranked(depth)(box["text"]), box))

print("\nof the 24 held-out questions, the right piece is ...")
for depth in (5, 10, 20, 50, 82):
    reach = sum(place(first_search(q["text"]), q) <= depth for q in ONE["held"])
    print(f"among the first {depth:2} of the first search: {reach}     in the first 5 after reranking them: {report(reranked(depth), ONE['held'])[2]}")
</script>
</py-cell>

<div slot="why">

**Still 42.** The model never read it. At depth 50 it does, and the piece jumps to place 2.

Look at the two columns: they are the same at every depth. In these questions, whatever reached the careful model came out in the first five, and whatever did not was lost. (On the practice questions, from depth 10 up, it dropped one that it had read.) So the depth sets a ceiling: **reranking cannot do better than the first search's recall at that depth**. When the right piece is missing after reranking, look first at whether it was among the candidates. If it was not, a better reranker changes nothing.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: use the score as a filter.** Scores are positive for good matches and negative for bad ones, it seems. A teammate adds a rule: if the best score is below 0, answer "I don't know".

<predict-q id="b2-p" kind="number" answer="0">

There are 8 held-out questions in everyday words, and the library answers all of them. How many survive the rule?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · below zero means no answer?" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rerank">
<script type="text/x-python" data-part="starter">
def best_score(question):
    return max(cross_encoder(question, list(PIECES)))

for kind in ("words", "code", "everyday"):
    scores = [best_score(q["text"]) for q in asks("held", kind)]
    print(f"{kind:9} {sum(s > 0 for s in scores)} of {len(scores)} above 0,  from {min(scores):6.2f} to {max(scores):5.2f}")

print("\nquestions that no piece answers:")
for q in NONE:
    if q["split"] == "held":
        print(f"{best_score(q['text']):7.2f}  {q['text']}")
</script>
</py-cell>

<div slot="why">

**None.** Every one of the eight scores below −5, although the right piece is in the first two each time. And the rule lets three of the six unanswerable questions through. "How long does the battery of a BX-220 last?" scores 5.15 against the page about batteries of the BX-200 and BX-210. There is no BX-220.

The score answers "does this text look like an answer to this wording?". It is good for comparing pieces **for one question**. It is not a probability, and its zero has no meaning for your data. The model was trained on search queries matched with web passages. A question like "My kid has a fever…" matched with a leave policy looks unlike both.

</div>
</break-it>

## In real models

What we expect to last:

- **Two stages: recall first, order second.** Get the right piece among the candidates cheaply, then spend on their order.
- **The depth is a price.** More pieces, a higher ceiling and a longer wait.
- **The reranker is one more judge with its own training.** It can be wrong where your first search is right.

The design is older than chat models. The 2019 paper by Nogueira and Cho took the first 1,000 passages found by BM25 and scored each with BERT, an earlier model that reads text and does not write any. MRR@10, which counts only the first ten places, on the public MS MARCO test rose from 16.5 to 35.8 (they print it times 100). That is a much larger jump than ours, on thousands of questions that resemble the training data, over a much weaker first search.

<right-now checked="2026-12-26">

**What products and vendors say.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| Source | What it says |
|---|---|
| Sentence Transformers docs | Retrieve "e.g. 100 possible hits", then rerank them with a cross-encoder |
| Anthropic's post on retrieval (2024) | Took the top 150 and kept 20. Failed retrievals fell from 2.9% to 1.9% with this step, on top of other improvements |
| Elastic | Reranking "makes sense on a small top-k result set, as one of the final steps in a pipeline" |
| Cohere | Up to 10,000 documents in one request for its rerank-v5.0 models. Scores lie between 0 and 1, but 0.91 is not "twice as relevant" as another score, and a threshold needs your own examples |

Our recorded model, 23 MB with 8-bit weights, is small. Larger rerankers may do better on everyday wording. We did not test any.

Sources: [Sentence Transformers](https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html) · [Anthropic](https://www.anthropic.com/engineering/contextual-retrieval) · [Elastic](https://www.elastic.co/docs/solutions/search/ranking/semantic-reranking) · [Cohere](https://docs.cohere.com/docs/reranking-best-practices)

</right-now>

**What to do with this as an engineer**

1. Measure recall of your first search at 10, 20, 50 and 100. That is your ceiling. If it is low, fix the search first.
2. Add a ready-made reranker and compare on labelled questions, side by side with your best single search.
3. Choose the depth from the time budget, on your own hardware.
4. Give it a timeout. If it fails, return the first search's order and count how often that happens.

## Go deeper

### What the model does with a pair

The question and the piece become one row of tokens, with markers around them:

```
[CLS]  my kid has a fever ... ?  [SEP]  leave policy > leave to care for someone ...  [SEP]
```

In every layer each token looks at every other token. This step is called [[attention]]. So "kid" can meet "a child", and "stay with them" can meet "care for". Our model has 6 such layers. After the last one, the numbers that stand at `[CLS]` go through one small extra layer, and a single number comes out: the raw score.

An embedding model has the same kind of layers. The difference is *when* question and piece meet. In a [[bi-encoder]] they meet at the very end, as two finished lists of numbers. In a cross-encoder they meet in the first layer. That is why it can see more, and why none of its work can be stored.

**Training.** The model gets pairs with a label: this passage answers this query, that one does not. Nogueira and Cho turned the output into a probability and used the usual loss for yes or no. For the wrong passages they took ones from BM25's first 1,000. That matters: a reranker's job is to separate passages that all look plausible, so it must practise on those. Our model learned from MS MARCO too, real search queries with passages from web pages.

### Time is pieces times length

A batch is a table, so every row must be equally long. Short pairs are filled up with empty tokens, called padding, and the model computes those as well. Real numbers from the first recording: 16 pairs filled to 107 tokens took 75 ms, and 16 pairs filled to 280 tokens took 282 ms. So 2.6 times the tokens took 3.7 times as long.

Then don't put a long piece into a batch of short ones. Sort the pieces by length before cutting them into batches. `PAIR_TOKENS` holds the real token count of every pair for one question.

<py-cell id="d1-padding" title="Exercise · less padding" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rerank">
<script type="text/x-python" data-part="starter">
def batches(ids, size):
    return [ids[start:start + size] for start in range(0, len(ids), size)]

def padded(ids, size, lengths):
    """Tokens the model computes when every batch is filled up to its longest pair."""
    return sum(____ for batch in batches(ids, size))

def by_length(ids, lengths):
    return ____                                  # the same ids, shortest first

ids = first_search("What do I do when only SMS has stopped?")
print("real tokens            ", sum(PAIR_TOKENS[i] for i in ids))
print("one batch of 82        ", padded(ids, 82, PAIR_TOKENS))
print("batches of 10, as found", padded(ids, 10, PAIR_TOKENS))
print("batches of 10, sorted  ", padded(by_length(ids, PAIR_TOKENS), 10, PAIR_TOKENS))
</script>
<script type="text/x-python" data-part="solution">
def batches(ids, size):
    return [ids[start:start + size] for start in range(0, len(ids), size)]

def padded(ids, size, lengths):
    """Tokens the model computes when every batch is filled up to its longest pair."""
    return sum(len(batch) * max(lengths[i] for i in batch) for batch in batches(ids, size))

def by_length(ids, lengths):
    return sorted(ids, key=lambda i: lengths[i])                                  # the same ids, shortest first

ids = first_search("What do I do when only SMS has stopped?")
print("real tokens            ", sum(PAIR_TOKENS[i] for i in ids))
print("one batch of 82        ", padded(ids, 82, PAIR_TOKENS))
print("batches of 10, as found", padded(ids, 10, PAIR_TOKENS))
print("batches of 10, sorted  ", padded(by_length(ids, PAIR_TOKENS), 10, PAIR_TOKENS))
</script>
<script type="text/x-python" data-part="check">
_l = {"a": 10, "b": 50, "c": 12, "d": 48}
_p = padded(["a", "b", "c", "d"], 2, _l)
assert _p != 120, "You added the real lengths. Padding fills every row up to the longest one of its batch: rows times longest."
assert _p == 196, f"Batches (a, b) and (c, d): 2 x 50 + 2 x 48 = 196. Yours: {_p}."
assert by_length(["a", "b", "c", "d"], _l) == ["a", "c", "d", "b"], f"Shortest first: a, c, d, b. Yours: {by_length(['a', 'b', 'c', 'd'], _l)}. Use lengths as the sort key."
assert padded(by_length(["a", "b", "c", "d"], _l), 2, _l) == 124, "Sorted, the batches are (a, c) and (d, b): 2 x 12 + 2 x 50 = 124."
</script>
<div data-hint>One batch costs its number of rows times its longest row: <code>len(batch) * max(...)</code>.</div>
<div data-hint><code>sorted(ids, key=lambda i: lengths[i])</code></div>
</py-cell>

One batch of 82 computes 9,102 tokens for 5,352 real ones. Sorted batches of 10 compute 5,642. We counted tokens here and did not time the batches: several small batches also have a cost of their own.

A trap when you do this: the scores come back in sorted order. Keep the ids with them, or you will give each piece its neighbour's score.

### Choosing the depth

Our rule, fixed before the run: on practice, take the smallest depth whose MRR is within 0.01 of the best. It picked 82, everything. The practice values were 0.777, 0.776, 0.776, 0.787 and 0.807. The last step came mostly from one question, whose right piece the first search had at place 80. That is a weak reason, and it only works because 82 pieces are few. On the held-out questions depth 10 had about the same MRR as 82, with one piece fewer in the first five, in about a tenth of the time.

More is not always better, either. Depth 20 is slightly behind depth 10 on the held-out questions, because a new candidate can also be a new mistake. "Drowning in Documents" (2024, revised 2025) measured this for much larger depths. Rerankers improved results at first and then "can even degrade quality beyond a certain limit". The authors found rerankers giving high scores to passages with no visible connection to the query. They call these phantom hits.

### A cutoff from your own data

Experiment 2 showed that 0 is the wrong cutoff. Can we find a right one? Take the best score of each practice question, and try every cutoff between two neighbours. Judge a cutoff by the average of two shares: questions with an answer that we keep, and questions without one that we refuse.

<py-cell id="d2-cutoff" title="Exercise · choose on practice, then look" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rerank">
<script type="text/x-python" data-part="setup">
def best_scores(questions):
    return [max(cross_encoder(q["text"], list(PIECES))) for q in questions]
</script>
<script type="text/x-python" data-part="starter">
def balance(cutoff, good, bad):
    kept = sum(s >= cutoff for s in good) / len(good)          # have an answer, and pass
    refused = ____                                             # have none, and are refused
    return (kept + refused) / 2

def choose(good, bad):
    scores = sorted(good + bad)
    middles = [(a + b) / 2 for a, b in zip(scores, scores[1:])]
    return max(middles, key=lambda c: ____)

none = {split: [q for q in NONE if q["split"] == split] for split in ("practice", "held")}
cutoff = choose(best_scores(asks("practice")), best_scores(none["practice"]))
print(f"chosen on practice: {cutoff:.2f}")
for split in ("practice", "held"):
    good, bad = best_scores(asks(split)), best_scores(none[split])
    print(f"{split:9} keeps {sum(s >= cutoff for s in good)} of {len(good)}, refuses {sum(s < cutoff for s in bad)} of {len(bad)}")
</script>
<script type="text/x-python" data-part="solution">
def balance(cutoff, good, bad):
    kept = sum(s >= cutoff for s in good) / len(good)          # have an answer, and pass
    refused = sum(s < cutoff for s in bad) / len(bad)                                             # have none, and are refused
    return (kept + refused) / 2

def choose(good, bad):
    scores = sorted(good + bad)
    middles = [(a + b) / 2 for a, b in zip(scores, scores[1:])]
    return max(middles, key=lambda c: balance(c, good, bad))

none = {split: [q for q in NONE if q["split"] == split] for split in ("practice", "held")}
cutoff = choose(best_scores(asks("practice")), best_scores(none["practice"]))
print(f"chosen on practice: {cutoff:.2f}")
for split in ("practice", "held"):
    good, bad = best_scores(asks(split)), best_scores(none[split])
    print(f"{split:9} keeps {sum(s >= cutoff for s in good)} of {len(good)}, refuses {sum(s < cutoff for s in bad)} of {len(bad)}")
</script>
<script type="text/x-python" data-part="check">
_g, _b = [5.0, 4.0, 1.0], [2.0, 0.0]
assert abs(balance(3, _g, _b) - (2/3 + 1) / 2) < 1e-9, f"At cutoff 3 two of three good ones pass and both bad ones are refused: (2/3 + 1) / 2 = 0.83. Yours: {balance(3, _g, _b):.2f}. Refused means below the cutoff, as a share of bad."
assert choose(_g, _b) == 3.0, f"The best middle for this toy case is 3.0. Yours: {choose(_g, _b)}. The key should call balance with this cutoff c."
</script>
<div data-hint>Count the scores in <code>bad</code> that are below the cutoff, and divide by <code>len(bad)</code>.</div>
<div data-hint><code>balance(c, good, bad)</code></div>
</py-cell>

On practice the cutoff refuses all six unanswerable questions. Held out it refuses four of six, and it throws away 10 of 32 questions that have an answer. A cutoff on this score is a poor "I don't know" for this library. [Saying "I don't know"](#/l/9-rag/saying-i-dont-know) builds the alternatives.

### A good idea that did not survive

On practice, embeddings and the reranker failed on different questions. That calls for joining their two lists with reciprocal rank fusion. We tried three such joins on practice. The best one scored higher than everything else there, so we wrote it down and tested it once.

<py-cell id="d3-join" title="Try it · practice against held out" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rerank">
<script type="text/x-python" data-part="starter">
joined = lambda question: fuse([by_meaning(question), reranked(82)(question)])

for split in ("practice", "held"):
    print(split)
    for name, find in (("embeddings", by_meaning), ("reranked", reranked(82)), ("both joined", joined)):
        print(f"   {name:12}", report(find, ONE[split]))
</script>
</py-cell>

Practice: 0.876 for the join, against 0.807 for the reranker at depth 82. Held out: 0.752 against 0.875. The best idea of the first round is the worst of the second, below even the first search. With 24 questions, the best of several tries is partly the luckiest. This is the whole reason for keeping questions back.

### Is 7 against 2 proof?

Seven questions got better and two got worse. If reranking made no difference, each of the nine moves would be a coin toss. A split at least as uneven as 7 to 2, either way, then comes up 18% of the time. So this alone does not rule out luck. What makes us believe in *some* gain is that practice points the same way: four better, one worse. Both counts compare with the joined first search; on practice, embeddings alone still did better than the reranker. The size of the gain stays uncertain. [Comparing two versions](#/l/11-evals/comparing-two-versions) builds this test.

### What a reranker cannot see

**Age.** Our library holds an old and a new refund policy. In 6 questions about such pairs, the outdated version scored higher twice, for example 7.66 against 7.44. Both texts answer the question equally well, and the date is not in the text. Filter by date before or after. Do not expect relevance to mean freshness.

**Numbers and ranges.** "30 lockers are offline, whom do I call?" needs the table row for 6 to 50 lockers. The first search had that table first. The reranker put a paragraph about offline lockers above it, 0.34 to 0.31.

**The set.** It scores each piece alone. If the best three say the same thing, you get the same thing three times. For the 8 held-out questions that need two facts, the share of facts in the first five stayed at 0.94.

### A larger model or a smaller one?

The page of our model lists its relatives, measured by their authors on a public test set and a V100 graphics card. nDCG@10 scores the whole order of the first ten; higher is better.

| Model | nDCG@10 | Passages per second |
|---|---|---|
| TinyBERT-L2 | 69.84 | 9,000 |
| MiniLM-L6 (ours) | 74.30 | 1,800 |
| MiniLM-L12 | 74.31 | 960 |

Twice the layers bought 0.01 points there and cost almost half the speed. A smaller model that reads 50 candidates can beat a larger one that has time for 10. You can only find out with your own questions.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| No change after adding the reranker | Its order is thrown away, or the depth equals the number you keep and the model that answers ignores order | Log the place before and after for each result |
| Results are clearly worse than before | Sorted from low to high, or question and passage swapped | Score one obvious pair and one absurd pair |
| Each piece seems to have a wrong score | Pieces were sorted by length and the scores not matched back | Score one piece alone and compare |
| Good for short pieces, bad for long ones | The end of the pair is cut off. Our model reads at most 512 tokens | Count tokens of the longest pair |
| Sometimes very slow | One long piece fills up a whole batch, or the depth is not limited | Log pieces, longest pair and time |
| A cutoff worked last month and not now | The model was updated. Scores are not comparable between models | Store the model's version with the cutoff |

### Interview questions

**Why not use the cross-encoder for the whole search?** It must read every document again for each question. At 5 ms a piece, a million pieces take an hour and a half.

**Recall@50 of the first search is 80%. What is the best the reranker can reach?** 80% of questions, at depth 50. It only reorders.

**The reranker improved MRR but answers did not improve. Why?** If the model gets five pieces and the right one was already among them, its place may not matter to it. Compare recall at the number you really send, and then the answers.

**How do you pick the depth?** Plot quality and time against depth on labelled questions, on production hardware. Take the smallest depth on the flat part that fits the budget.

**The reranking service is down. What does the user get?** The first search's order, after a short timeout, with a counter and an alert.

**Rerank or raise k?** If the reading model can take 20 pieces, sending 20 may be simpler. It costs tokens on every request and puts more noise in the prompt. Reranking costs time and one more service. Try the larger k first. It is one line.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What does a cross-encoder read, and why can none of its work be done in advance?

<div slot="answer">

The question and one piece together, as one input. The question is part of the input, so every new question means reading every candidate again.

</div>
</recall-q>
<recall-q id="r2">

The right piece is at place 42 and you rerank the first 20. Where does it end up, and what does that say about depth?

<div slot="answer">

At 42. The model never read it. Reranking cannot do better than the first search's recall at the chosen depth.

</div>
</recall-q>
<recall-q id="r3">

A reranker gives its best piece a score of −9. Is there no answer in the library?

<div slot="answer">

You cannot tell. The score orders pieces for one question. All eight of our held-out questions in everyday words scored below −5 and had an answer, and an unanswerable one scored above 5.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="nogueira-cho-bert-reranking,drowning-in-documents,sbert-retrieve-rerank,ms-marco-minilm-l6,cohere-rerank-best-practices,anthropic-contextual-retrieval"></res-list>

If your questions have parts, or use words that the library never uses, changing the question may help more than changing the order: [query rewriting](#/l/9-rag/query-rewriting). If one search is not enough because the second depends on the first, let the model search in a loop: [agentic search](#/l/9-rag/agentic-search).
