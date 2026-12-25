---
id: 9-rag/retrieval-metrics
title: Measuring 1: recall@k, MRR, nDCG
build: Write recall@k, reciprocal rank and nDCG in plain Python, and score two real searches on 30 labelled questions.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics", "python-slicing", "python-zip-enumerate"]
widget: retrieval-metrics
sources:
  - Manning, Raghavan and Schütze, Introduction to Information Retrieval, section 8.4 | https://nlp.stanford.edu/IR-book/html/htmledition/evaluation-of-ranked-retrieval-results-1.html | 2008
  - Thakur et al., BEIR | https://arxiv.org/abs/2104.08663 | 2021-04-17
  - scikit-learn 1.10, ndcg_score | https://scikit-learn.org/stable/modules/generated/sklearn.metrics.ndcg_score.html | opened 2026-12-26
  - Anthropic, Contextual Retrieval | https://www.anthropic.com/engineering/contextual-retrieval | 2024-09-19
  - Dropbox, Using LLMs to amplify human labeling | https://dropbox.tech/machine-learning/llm-human-labeling-improving-search-relevance-dropbox-dash | 2026-02-26
---

You have two searches over the same handbook: one matches words (BM25), one matches meaning (embeddings). So far we counted "right document first" and "in the first three". Those two counts have names, and they are not always enough. In this lesson you write the three numbers that every retrieval paper and dashboard reports, and learn what each one cannot see.

### What runs on this page

- **The documents and questions** are the invented Brindle Lockers handbook: 25 documents and 30 questions. Each question is labelled with the one document that answers it.
- **Both searches really run here.** BM25 counts words. The search by meaning compares recorded [[embeddings|embedding]] of all-MiniLM-L6-v2, a small open model.

## Predict

<predict-q id="p-which" kind="choice">

Four questions, two searches. Search A puts the right document at positions 1, 1, 1 and 10. Search B puts it at 2, 2, 2 and 2. Your chat model is given the first 3 documents and answers from them. Which search do you ship?

- A. It is first three times out of four
- <span data-correct>B. Its right document always reaches the model</span>
- They are equally good

<div slot="reveal">

**B.** The model reads three documents, so a document at position 2 is read and one at position 10 is not. A loses one question in four. B loses none.

A person who clicks only the top result would prefer A. So there is no best search until you say who reads the results and how many they read. Each metric below has that decision built in.

</div>
</predict-q>

## Play

Each small box is one of the 30 questions. It shows the position of the right document, for BM25 and then for meaning. A position in brackets is outside the first k.

1. Move **k** from 1 to 10. Which of the three metrics never moves, and why?
2. Set k to 10. How much is left of the difference between the two searches?
3. Pick "The doors are frozen shut", then "A driver left the company". Which search do you want?

<metric-lab id="ml"></metric-lab>

The player works out the three numbers for the question and the search you picked.

<flow-player flow="metric-steps" input-from="#ml" title="Three numbers from one ranking"></flow-player>

## The idea

<catch-up id="eval-basics">

In this lesson: the examples are the 30 questions, the check looks at a list of documents instead of an answer, and nothing calls a chat model.

</catch-up>

A search returns a [[ranking]]: document ids, best first. You also have labels: which documents are [[relevant|relevance]], meaning that they answer the question. Take one small ranking and follow it through all three metrics.

| Position | Document | Label |
|---|---|---|
| 1 | b | 0, no use |
| 2 | a | 2, answers the question |
| 3 | c | 1, helps |

**[[Recall@k|recall-at-k]]: did it reach the reader?** It is the share of the relevant documents that are among the first k. Here only `a` answers the question. Recall@1 is 0 of 1, so 0. Recall@3 is 1 of 1, so 1. Inside the first k, order does not matter.

**[[Reciprocal rank|mrr]]: how far down is the first right one?** One divided by its position. Position 2 gives 1/2. Position 1 would give 1, and never found gives 0. The average over all questions is called MRR, mean reciprocal rank.

**[[nDCG|ndcg]]: is the whole order good?** This is the one that uses the 0, 1, 2 labels. A document at position p gives its label divided by log2(p + 1). That divisor is 1 at the top, then 1.58, then 2: the further down, the less it counts.

- This ranking earns 0/1 + 2/1.58 + 1/2 = **1.76**. That sum is the DCG, discounted cumulative gain.
- The best possible order is a, c, b. It earns 2/1 + 1/1.58 = **2.63**.
- nDCG is one divided by the other: 1.76 / 2.63 = **0.67**. The n is for normalised: 1 means "could not be ordered better".

<figure class="hand-note">
<svg viewBox="0 0 460 172" role="img" aria-label="Recall at k asks: is it in the first k? Reciprocal rank asks: how far down is the first right one? nDCG asks: is the whole order good?">
  <text x="12" y="34" font-size="20">recall@k</text>
  <text x="150" y="34" font-size="19">is it in the first k?</text>
  <text x="12" y="80" font-size="20">MRR</text>
  <text x="150" y="80" font-size="19">how far down is the first one?</text>
  <text x="12" y="126" font-size="20">nDCG@k</text>
  <text x="150" y="126" font-size="19">is the whole order good?</text>
  <path class="ink hl" d="M10 42 Q50 48 96 41"/>
  <text x="12" y="162" font-size="16" class="soft">a chat model that reads k documents: start with the first line</text>
</svg>
</figure>

<predict-q id="p-half" kind="number" answer="0.5" accept="0.5|1/2|.5|0,5">

The right document moves from position 1 to position 2, and it is the only relevant one. What is its reciprocal rank now?

<div slot="reveal">

**0.5.** It lost half of its value for one step. Moving from 9 to 10 costs only about 0.01. nDCG is gentler: the same step from 1 to 2 leaves 1/1.58 = 0.63.

</div>
</predict-q>

These are pass rates in spirit, like a test suite. The comparison stops at the labels: a test knows its expected value, while a label is one person's judgement of what helps.

## Code along

Already loaded: `QUESTIONS` (each with `text` and `answers`), and two searches. `by_words(question)` and `by_meaning(question)` return document ids, best first.

### Step 1: recall@k

<catch-up id="python-slicing">

In this lesson: `ranking[:k]` is the first k ids. If the ranking is shorter than k, you get what there is, with no error.

</catch-up>

<py-cell id="s1-recall" title="Step 1 · did it reach the reader?" uses="handbook,bm25,handbook_vectors,two_searches">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
def recall_at_k(ranking, relevant, k):
    found = [doc_id for doc_id in relevant if doc_id in ____]      # relevant documents among the first k
    return len(found) / ____

print(recall_at_k(["b", "a", "c"], ["a"], 1), recall_at_k(["b", "a", "c"], ["a"], 3))
print(recall_at_k(["b", "a", "c"], ["a", "z"], 3), "<- two relevant documents, one found")

frozen = "The doors are frozen shut"
for name, find in (("BM25", by_words), ("meaning", by_meaning)):
    print(name, find(frozen)[:3], recall_at_k(find(frozen), ["freezing-weather"], 3))
</script>
<script type="text/x-python" data-part="solution">
def recall_at_k(ranking, relevant, k):
    found = [doc_id for doc_id in relevant if doc_id in ranking[:k]]      # relevant documents among the first k
    return len(found) / len(relevant)

print(recall_at_k(["b", "a", "c"], ["a"], 1), recall_at_k(["b", "a", "c"], ["a"], 3))
print(recall_at_k(["b", "a", "c"], ["a", "z"], 3), "<- two relevant documents, one found")

frozen = "The doors are frozen shut"
for name, find in (("BM25", by_words), ("meaning", by_meaning)):
    print(name, find(frozen)[:3], recall_at_k(find(frozen), ["freezing-weather"], 3))
</script>
<script type="text/x-python" data-part="check">
_r = ["b", "a", "c", "d"]
assert recall_at_k(_r, ["a"], 1) == 0, f"The relevant document is at position 2, so recall@1 is 0. Yours: {recall_at_k(_r, ['a'], 1)}. Look only at the first k: ranking[:k]."
assert recall_at_k(_r, ["a"], 3) == 1, f"The only relevant document is in the first three, so recall@3 is 1. Yours: {recall_at_k(_r, ['a'], 3)}. Divide by the number of RELEVANT documents, len(relevant). Dividing by k gives another metric, precision@k."
assert recall_at_k(_r, ["a", "z"], 3) == 0.5, f"One of two relevant documents was found, so 0.5. Yours: {recall_at_k(_r, ['a', 'z'], 3)}."
</script>
<div data-hint>The first k ids of a list: <code>ranking[:k]</code>.</div>
<div data-hint>The share is taken of the documents that should have been found: <code>len(relevant)</code>.</div>
</py-cell>

With one labelled answer per question, recall@3 is 0 or 1 for each question. Its average is our old count "in the first three", divided by 30.

### Step 2: reciprocal rank

<catch-up id="python-zip-enumerate">

In this lesson: `enumerate(ranking, start=1)` gives position 1, 2, 3 instead of 0, 1, 2.

</catch-up>

<py-cell id="s2-rr" title="Step 2 · how far down?" uses="handbook,bm25,handbook_vectors,two_searches">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
def reciprocal_rank(ranking, relevant):
    for position, doc_id in enumerate(ranking, start=1):
        if doc_id in relevant:
            return ____                 # stop at the first relevant one
    return ____                         # nothing relevant anywhere

def mean(numbers):
    numbers = list(numbers)
    return sum(numbers) / len(numbers)

print(reciprocal_rank(["b", "a", "c"], ["a"]))
for name, find in (("BM25", by_words), ("meaning", by_meaning)):
    print(name, "MRR", round(mean(reciprocal_rank(find(q["text"]), q["answers"]) for q in QUESTIONS), 3))
</script>
<script type="text/x-python" data-part="solution">
def reciprocal_rank(ranking, relevant):
    for position, doc_id in enumerate(ranking, start=1):
        if doc_id in relevant:
            return 1 / position         # stop at the first relevant one
    return 0.0                          # nothing relevant anywhere

def mean(numbers):
    numbers = list(numbers)
    return sum(numbers) / len(numbers)

print(reciprocal_rank(["b", "a", "c"], ["a"]))
for name, find in (("BM25", by_words), ("meaning", by_meaning)):
    print(name, "MRR", round(mean(reciprocal_rank(find(q["text"]), q["answers"]) for q in QUESTIONS), 3))
</script>
<script type="text/x-python" data-part="check">
_a = reciprocal_rank(["b", "a", "c"], ["a"])
assert _a == 0.5, f"The relevant document is at position 2, so 1/2 = 0.5. Yours: {_a}. The position itself grows when the search gets worse; divide 1 by it."
assert reciprocal_rank(["a", "b"], ["a", "b"]) == 1, "With two relevant documents only the first one counts. It is at position 1, so 1."
_z = reciprocal_rank(["b", "c"], ["a"])
assert _z == 0, f"Never found should give 0, the worst value. Yours: {_z}. If you leave such questions out (None), the average looks better than the search is."
</script>
<div data-hint>Position 2 must give 0.5, position 4 must give 0.25.</div>
<div data-hint><code>1 / position</code>, and <code>0.0</code> after the loop.</div>
</py-cell>

BM25 has an MRR of 0.729 and meaning 0.843. Do not read 0.843 as "position 1.2 on average". Eight questions with seven at position 1 and one at position 8 have an MRR of 0.89. With six at position 1 and two at position 2 it is 0.88. The average hides which one you have.

### Step 3: nDCG@k

For this we need finer labels. We read the 30 questions again and marked documents that do not answer but that the person would want open beside the answer: for "The new version is broken, how do we go back?", the rollback page is a 2 and the deploy page a 1. Eight questions got such extra labels, before any nDCG was computed. `grades_for(q)` returns them, for example `{"deploy": 1, "rollback": 2}`.

<py-cell id="s3-ndcg" title="Step 3 · is the order good?" uses="handbook,bm25,handbook_vectors,two_searches,retrieval_metrics">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
del dcg, ndcg_at_k          # yours to write
</script>
<script type="text/x-python" data-part="starter">
import math

def dcg(gains):
    return sum(gain / ____ for position, gain in enumerate(gains, start=1))

def ndcg_at_k(ranking, grades, k):
    got = dcg([grades.get(doc_id, 0) for doc_id in ranking[:k]])      # an id without a label counts 0
    ideal = dcg(sorted(____, reverse=True)[:k])                       # the best possible order
    return got / ideal

print(round(dcg([0, 2, 1]), 2), round(dcg([2, 1]), 2), round(ndcg_at_k(["b", "a", "c"], {"a": 2, "c": 1}, 3), 2))
for name, find in (("BM25", by_words), ("meaning", by_meaning)):
    print(name, "nDCG@3", round(mean(ndcg_at_k(find(q["text"]), grades_for(q), 3) for q in QUESTIONS), 3))
</script>
<script type="text/x-python" data-part="solution">
import math

def dcg(gains):
    return sum(gain / math.log2(position + 1) for position, gain in enumerate(gains, start=1))

def ndcg_at_k(ranking, grades, k):
    got = dcg([grades.get(doc_id, 0) for doc_id in ranking[:k]])      # an id without a label counts 0
    ideal = dcg(sorted(grades.values(), reverse=True)[:k])            # the best possible order
    return got / ideal

print(round(dcg([0, 2, 1]), 2), round(dcg([2, 1]), 2), round(ndcg_at_k(["b", "a", "c"], {"a": 2, "c": 1}, 3), 2))
for name, find in (("BM25", by_words), ("meaning", by_meaning)):
    print(name, "nDCG@3", round(mean(ndcg_at_k(find(q["text"]), grades_for(q), 3) for q in QUESTIONS), 3))
</script>
<script type="text/x-python" data-part="check">
_d = dcg([0, 2, 1])
assert abs(_d - 1.7619) < 0.001, f"0/1 + 2/1.58 + 1/2 is 1.76. Yours: {_d:.3f}. The divisor is math.log2(position + 1): without the + 1, position 1 would divide by log2(1), which is 0."
assert abs(dcg([3]) - 3) < 1e-9, "At position 1 the divisor is log2(2) = 1, so nothing is taken off."
_g = {"a": 2, "c": 1}
assert abs(ndcg_at_k(["a", "c", "b"], _g, 3) - 1) < 1e-9, "a, c, b is the best possible order, so its nDCG is 1."
_m = ndcg_at_k(["c", "x", "y"], _g, 3)
assert abs(_m - 0.3801) < 0.001, f"This ranking misses the document that answers, so it cannot be perfect: 1/2.63 = 0.38. Yours: {_m:.2f}. The ideal must come from ALL labels, grades.values(), not from the documents that were returned."
</script>
<div data-hint>The divisor at positions 1, 2, 3 is 1, 1.58, 2: <code>math.log2(position + 1)</code>.</div>
<div data-hint>The best order puts the highest labels first: sort <code>grades.values()</code>.</div>
</py-cell>

### Step 4: one report, and the questions behind it

An average that moved tells you to look. So count, question by question, which search did better.

<py-cell id="s4-report" title="Step 4 · who wins, question by question" uses="handbook,bm25,handbook_vectors,two_searches,retrieval_metrics">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
def duel(find_a, find_b, score):
    """(questions A wins, questions B wins, ties)"""
    a_wins = b_wins = ties = 0
    for q in QUESTIONS:
        a, b = score(find_a(q["text"]), q), ____          # the same score for B's ranking
        if a > b:
            a_wins += 1
        elif ____:
            b_wins += 1
        else:
            ties += 1
    return a_wins, b_wins, ties

for name, find in (("BM25", by_words), ("meaning", by_meaning)):
    print(f"{name:8} recall@3 {mean(recall_at_k(find(q['text']), q['answers'], 3) for q in QUESTIONS):.3f}"
          f"   MRR {mean(reciprocal_rank(find(q['text']), q['answers']) for q in QUESTIONS):.3f}"
          f"   nDCG@3 {mean(ndcg_at_k(find(q['text']), grades_for(q), 3) for q in QUESTIONS):.3f}")

print("BM25 wins, meaning wins, ties")
print("  recall@3       ", duel(by_words, by_meaning, lambda ranking, q: recall_at_k(ranking, q["answers"], 3)))
print("  reciprocal rank", duel(by_words, by_meaning, lambda ranking, q: reciprocal_rank(ranking, q["answers"])))
</script>
<script type="text/x-python" data-part="solution">
def duel(find_a, find_b, score):
    """(questions A wins, questions B wins, ties)"""
    a_wins = b_wins = ties = 0
    for q in QUESTIONS:
        a, b = score(find_a(q["text"]), q), score(find_b(q["text"]), q)          # the same score for B's ranking
        if a > b:
            a_wins += 1
        elif b > a:
            b_wins += 1
        else:
            ties += 1
    return a_wins, b_wins, ties

for name, find in (("BM25", by_words), ("meaning", by_meaning)):
    print(f"{name:8} recall@3 {mean(recall_at_k(find(q['text']), q['answers'], 3) for q in QUESTIONS):.3f}"
          f"   MRR {mean(reciprocal_rank(find(q['text']), q['answers']) for q in QUESTIONS):.3f}"
          f"   nDCG@3 {mean(ndcg_at_k(find(q['text']), grades_for(q), 3) for q in QUESTIONS):.3f}")

print("BM25 wins, meaning wins, ties")
print("  recall@3       ", duel(by_words, by_meaning, lambda ranking, q: recall_at_k(ranking, q["answers"], 3)))
print("  reciprocal rank", duel(by_words, by_meaning, lambda ranking, q: reciprocal_rank(ranking, q["answers"])))
</script>
<script type="text/x-python" data-part="check">
_rr = lambda ranking, q: reciprocal_rank(ranking, q["answers"])
_d = duel(by_words, by_meaning, _rr)
assert sum(_d) == 30, f"Wins and ties should add up to 30 questions. Yours: {_d}."
assert duel(by_words, by_words, _rr) == (0, 0, 30), f"A search against itself is 30 ties. Yours: {duel(by_words, by_words, _rr)}. The second branch is b > a, not b >= a or else."
assert _d == (5, 10, 15), f"By reciprocal rank BM25 wins 5, meaning wins 10, and 15 are ties. Yours: {_d}. Did B's ranking come from find_b?"
</script>
<div data-hint>B's score has the same shape as A's: <code>score(find_b(q["text"]), q)</code>.</div>
<div data-hint>B wins only when it is strictly better: <code>b &gt; a</code>.</div>
</py-cell>

| 30 questions | recall@3 | MRR | nDCG@3 |
|---|---|---|---|
| BM25 | 0.833 (25 of 30) | 0.729 | 0.713 |
| Meaning | 0.900 (27 of 30) | 0.843 | 0.832 |
| Questions won, BM25 to meaning | 3 to 5 | 5 to 10 | |

All three metrics prefer meaning. But "0.900 against 0.833" is **two questions**. Three questions went the other way, so BM25 still finds things meaning does not. With 30 questions a difference of one or two could easily turn round with the next 30. Go deeper puts a number on that.

## Break it

<break-it id="b1">

**Experiment 1: a perfect score.** A teammate reports recall@25 for a new search. The handbook has 25 documents. The new search ignores the question and returns all documents in alphabetical order.

<predict-q id="b1-p" kind="number" answer="1" accept="1|1.0|100%|100">

What is its recall@25, from 0 to 1?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a search that ignores the question" uses="handbook,bm25,handbook_vectors,two_searches,retrieval_metrics">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
alphabetical = lambda question: sorted(TEXTS)

for k in (1, 3, 10, 25):
    print(f"k = {k:2}", end="")
    for name, find in (("alphabetical", alphabetical), ("BM25", by_words), ("meaning", by_meaning)):
        value = mean(recall_at_k(find(q["text"]), q["answers"], k) for q in QUESTIONS)
        print(f"   {name} {value:.2f}", end="")
    print()
</script>
</py-cell>

<div slot="why">

**1.00.** Everything is in the first 25, so nothing can be missing. At k = 10 it still gets 0.33, and the two real searches look almost the same: 0.97 and 1.00. At k = 1 they are 0.60 and 0.77.

Recall only rises with k, and the price of a large k is not in the number. The price is real: more tokens for the model to read, more cost, more text beside the answer to be misled by. So a recall figure without its k means nothing, and k should be the number of documents your product really passes on. Put a silly search next to the real ones once. It shows which part of the score comes for free.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: labels from the old search.** Labelling is slow, so a teammate saves time. They run each question through BM25, look at its first three results, and mark the right one. If none of the three is right, they drop the question as "no good answer". Then they compare the two searches on what is left.

<predict-q id="b2-p" kind="choice">

On the full set, meaning beats BM25 by 27 to 25. What does the new set say?

- The same: meaning is ahead
- They come out about equal
- <span data-correct>BM25 is ahead, with a perfect score</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · questions the old search could answer" uses="handbook,bm25,handbook_vectors,two_searches,retrieval_metrics">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
kept = [q for q in QUESTIONS if recall_at_k(by_words(q["text"]), q["answers"], 3) == 1]

for label, questions in (("all questions", QUESTIONS), ("labelled from BM25's results", kept)):
    print(label, len(questions))
    for name, find in (("BM25", by_words), ("meaning", by_meaning)):
        found = sum(recall_at_k(find(q["text"]), q["answers"], 3) for q in questions)
        print(f"   {name:8} recall@3 {found / len(questions):.2f}   MRR {mean(reciprocal_rank(find(q['text']), q['answers']) for q in questions):.3f}")

print("dropped:", [q["text"] for q in QUESTIONS if q not in kept])
</script>
</py-cell>

<div slot="why">

**BM25 is ahead, 1.00 to 0.88.** Its own failures were removed before the exam began. MRR turns round too, 0.847 to 0.838. Nobody cheated and no line of code is wrong.

This happens in public benchmarks. The BEIR authors looked at one set, TREC-COVID, for documents in the top 10 that no annotator had ever seen, and marked them. The embedding search ANCE went from 0.654 to 0.735 in nDCG@10, from slightly behind BM25 to 6.7 points ahead of it. BM25 itself moved from 0.656 to 0.668.

Unlabelled counts as wrong in all three metrics. So label from the results of **every** search you compare, mixed so that the judge cannot tell whose they are. That is called [[pooling|judgement-pool]]. Keep the questions nobody answered: they are the most useful ones you have.

</div>
</break-it>

## In real models

What we expect to last:

- **These metrics judge the search, not the answer.** A chat model can be handed the right document and still answer wrongly, and that needs [a second kind of measurement](#/l/9-rag/faithfulness). But a document that never arrives cannot be used, so recall@k is close to a ceiling on what the whole system can do from its documents.
- **k comes from the product.** Count what the next step reads. The metric's k is that number.
- **A label set is an asset.** The metrics are about ten lines. The labels took the work, and every later lesson of this module uses them.
- **Look at groups, then at questions, then at the average.**

<right-now checked="2026-12-26">

**Who reports what.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

- **BEIR**, a benchmark of 18 datasets, reports nDCG@10. Its reason: MRR and MAP "fail to evaluate tasks with graded relevance judgements".
- **Anthropic's Contextual Retrieval post** (2024) reports "1 minus recall@20", the share of relevant documents missing from the first 20, because 20 pieces go to the model. Its best setup went from 5.7% to 1.9%.
- **scikit-learn 1.10.0** has `ndcg_score`. Its gain is the label itself, as in step 3. The textbook of Manning and others uses 2 to the power of the label, minus 1.

Sources: [BEIR](https://arxiv.org/abs/2104.08663) · [Anthropic](https://www.anthropic.com/engineering/contextual-retrieval) · [scikit-learn](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.ndcg_score.html)

</right-now>

### Who writes a million labels?

Read the problem and decide before you open the card.

<wild-card id="dropbox-dash-relevance-labels" ask></wild-card>

**What to do with this as an engineer**

1. Write down how many documents the next step reads. That is k.
2. Report recall@k first, one order metric (MRR or nDCG) second, and always the number of questions.
3. Print the list of questions that changed beside every new average.
4. Label from all searches you compare, and add real questions as they arrive.

## Go deeper

### Precision, and why RAG people talk about recall

The sister of recall is **[[precision@k|precision-at-k]]**: the share of the first k that is relevant. The code differs in one place, the divisor: k instead of the number of relevant documents.

With one relevant document per question, precision@3 can never exceed 1/3. A perfect search scores 0.33. The textbook names the problem: precision at k "does not average well, since the total number of relevant documents for a query has a strong influence on precision at k". It is a fair number when many documents are relevant, such as a shop's result page. For a handbook it mostly measures how many right answers exist.

Precision still matters for a chat model: two useless documents of three cost tokens and may mislead. You can see it as the price of k rather than as a score. The usual order of work is: get recall high with a generous k, then cut the list with something more careful. [Reranking](#/l/9-rag/reranking) is that cut.

### Where 1/p and log2 come from

Neither is a law of nature. They are chosen shapes: both start at 1, both fall, and both fall fastest at the top.

| Position of the only right document | Recall@3 | Reciprocal rank | nDCG@10 |
|---|---|---|---|
| 1 | 1 | 1 | 1 |
| 2 | 1 | 0.50 | 0.63 |
| 3 | 1 | 0.33 | 0.50 |
| 4 | 0 | 0.25 | 0.43 |
| 10 | 0 | 0.10 | 0.29 |

Read the rows as opinions. Reciprocal rank says the second place is half as good as the first: right for a voice assistant that reads out one result. nDCG says it is still worth 0.63: right for a list that people scan. Recall@3 says places 1 to 3 are equal and place 4 is worthless: right for a program that passes on three documents and no more.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Value of the right document by position. Recall at 3 is flat until 3 and then drops to zero. Reciprocal rank falls steeply. nDCG falls more slowly.">
  <path class="ink" d="M40 150 L440 150 M40 150 L40 20"/>
  <path class="ink hl" d="M50 40 L210 40 L212 149 L430 149"/>
  <path class="ink" d="M50 42 Q90 98 170 118 Q280 134 430 140"/>
  <path class="ink" d="M50 41 Q90 78 170 98 Q280 114 430 120"/>
  <text x="222" y="54" font-size="17">recall@3: a cliff</text>
  <text x="318" y="106" font-size="17">nDCG</text>
  <text x="230" y="146" font-size="16">1/position</text>
  <text x="46" y="174" font-size="16" class="soft">position 1</text>
  <text x="188" y="174" font-size="16" class="soft">3</text>
  <text x="410" y="174" font-size="16" class="soft">10</text>
</svg>
</figure>

The shape of the gain is a choice too. With the label itself, a 2 is worth two 1s. With 2 to the power of the label minus 1, a 2 is worth 3 and a 3 is worth 7, so the top label dominates more. On our handbook the two forms give 0.832 and 0.836 for meaning. With five label levels they can differ a lot. Two tools that both say "nDCG@10" may therefore disagree on the same ranking. Compute one toy ranking by hand in each before you compare their numbers.

### The ideal that came from the wrong place

This bug is easy to write and hard to see, because the result still lies between 0 and 1. The code below takes the best order **of what was returned** as its ideal. Find a ranking that exposes it, then repair it.

<py-cell id="d1-ideal" title="Exercise · catch the wrong ideal" uses="handbook,bm25,handbook_vectors,two_searches,retrieval_metrics">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
del ndcg_at_k
</script>
<script type="text/x-python" data-part="starter">
def buggy_ndcg(ranking, grades, k):
    gains = [grades.get(doc_id, 0) for doc_id in ranking[:k]]
    ideal = dcg(sorted(gains, reverse=True))              # the best order of what was RETURNED
    return dcg(gains) / ideal if ideal else 0.0

grades = {"a": 2, "c": 1}                                 # a answers the question, c only helps
exposes_it = ["____", "____", "____"]                     # three ids. The buggy version calls it perfect, but a is missing
print("buggy says", buggy_ndcg(exposes_it, grades, 3))

def fixed_ndcg(ranking, grades, k):
    gains = [grades.get(doc_id, 0) for doc_id in ranking[:k]]
    return dcg(gains) / ____

for name, find in (("BM25", by_words), ("meaning", by_meaning)):
    for label, metric in (("buggy", buggy_ndcg), ("fixed", fixed_ndcg)):
        print(name, label, round(mean(metric(find(q["text"]), grades_for(q), 3) for q in QUESTIONS), 3))
</script>
<script type="text/x-python" data-part="solution">
def buggy_ndcg(ranking, grades, k):
    gains = [grades.get(doc_id, 0) for doc_id in ranking[:k]]
    ideal = dcg(sorted(gains, reverse=True))              # the best order of what was RETURNED
    return dcg(gains) / ideal if ideal else 0.0

grades = {"a": 2, "c": 1}                                 # a answers the question, c only helps
exposes_it = ["c", "x", "y"]                              # three ids. The buggy version calls it perfect, but a is missing
print("buggy says", buggy_ndcg(exposes_it, grades, 3))

def fixed_ndcg(ranking, grades, k):
    gains = [grades.get(doc_id, 0) for doc_id in ranking[:k]]
    return dcg(gains) / dcg(sorted(grades.values(), reverse=True)[:k])

for name, find in (("BM25", by_words), ("meaning", by_meaning)):
    for label, metric in (("buggy", buggy_ndcg), ("fixed", fixed_ndcg)):
        print(name, label, round(mean(metric(find(q["text"]), grades_for(q), 3) for q in QUESTIONS), 3))
</script>
<script type="text/x-python" data-part="check">
assert "a" not in exposes_it, "Leave a out: the ranking should miss the document that answers the question."
assert buggy_ndcg(exposes_it, grades, 3) == 1, f"The buggy version should call your ranking perfect. It says {buggy_ndcg(exposes_it, grades, 3):.2f}. Put the helping document c first and two unlabelled ids after it."
_f = fixed_ndcg(["c", "x", "y"], grades, 3)
assert abs(_f - 0.3801) < 0.001, f"c, x, y should get 1 / 2.63 = 0.38. Yours: {_f:.2f}. The ideal comes from all labels: grades.values(), sorted, highest first."
_k = fixed_ndcg(["a"], {"a": 2, "c": 1, "d": 1}, 1)
assert abs(_k - 1) < 1e-9, f"With k = 1 the best possible is one document with label 2, so a alone is perfect. Yours: {_k:.2f}. Cut the ideal to k as well: [:k]."
</script>
<div data-hint>The buggy version is fooled when the few labelled documents that did come back are in a good order among themselves.</div>
<div data-hint><code>dcg(sorted(grades.values(), reverse=True)[:k])</code></div>
</py-cell>

The bug lifts BM25 from 0.713 to 0.772 and meaning from 0.832 to 0.853. It flatters the weaker search more, because it forgives what was not found. An inflated number also shrinks the gap you wanted to measure.

The cut `[:k]` on the ideal matters when a question has more labelled documents than k. Without it, a perfect top 3 could never reach 1.

### Is nine to four more than luck?

Meaning puts the right document first 23 times and BM25 18 times. Behind that: 9 questions only meaning gets right, 4 only BM25, and 17 where they agree. The 17 say nothing about which is better. If the two searches were equally good, each of the 13 decided questions would be a coin toss. How often would 13 tosses split 9 to 4 or worse? That is the [[sign test|sign-test]], and [Prompt optimisation](#/l/8-building/prompt-optimisation) used it for two prompts.

There are 2^13 = 8,192 equally likely sequences of 13 tosses. `math.comb(13, 4)` counts those with exactly 4 heads. Add up 0, 1, 2, 3 and 4 heads, then double, because the split could go either way.

<py-cell id="d2-sign" title="Exercise · the sign test" uses="retrieval_metrics">
<script type="text/x-python" data-part="starter">
import math

def sign_test(wins, losses):
    """The chance that fair coin tosses split at least this unevenly, in either direction."""
    n = wins + losses
    fewer = min(wins, losses)
    ways = sum(math.comb(n, i) for i in range(____))      # 0, 1, ... up to and including `fewer`
    return min(1.0, 2 * ways / ____)

for wins, losses in ((9, 4), (10, 5), (5, 3), (12, 3), (6, 0)):
    print(f"{wins} to {losses}: {sign_test(wins, losses):.3f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def sign_test(wins, losses):
    """The chance that fair coin tosses split at least this unevenly, in either direction."""
    n = wins + losses
    fewer = min(wins, losses)
    ways = sum(math.comb(n, i) for i in range(fewer + 1))      # 0, 1, ... up to and including `fewer`
    return min(1.0, 2 * ways / 2 ** n)

for wins, losses in ((9, 4), (10, 5), (5, 3), (12, 3), (6, 0)):
    print(f"{wins} to {losses}: {sign_test(wins, losses):.3f}")
</script>
<script type="text/x-python" data-part="check">
_s = sign_test(6, 0)
assert abs(_s - 0.03125) < 1e-9, f"6 to 0: one sequence of 64 has no heads, doubled is 2/64 = 0.031. Yours: {_s:.4f}. range(n) stops before n, so you need fewer + 1. There are 2 ** n sequences."
_n = sign_test(9, 4)
assert abs(_n - 0.26685) < 0.001, f"9 to 4 should give 0.267. Yours: {_n:.3f}. Count 0, 1, 2, 3 AND 4 heads."
assert sign_test(4, 9) == _n, "The answer should not depend on which search you call the winner."
</script>
<div data-hint><code>range(5)</code> gives 0 to 4. You want to include <code>fewer</code>.</div>
<div data-hint>n tosses have <code>2 ** n</code> equally likely sequences.</div>
</py-cell>

**9 to 4 happens by luck about 27 times in 100.** The usual line is 5 in 100. So our 30 questions do not prove that meaning is the better search here, although every metric says so. They make it likely enough to go on and too weak to announce. With the same share of wins and more questions, the picture clears: that is what [Sample size and confidence intervals](#/l/11-evals/sample-size-and-confidence) works out.

This does not mean the measurement was useless. The 13 questions are real, and reading them told us *what* each search is good at. A small set is a good microscope and a poor scale.

### The label decides what "better" means

Our handbook has an old and a new refund policy. We gave the old one a 0: it is about the right topic and tells the agent the wrong amount. Someone else might give it a 1, since it is "related". Nothing about the searches changes when you run this.

<py-cell id="d3-old" title="Try it · what is an outdated page worth?" uses="handbook,bm25,handbook_vectors,two_searches,retrieval_metrics">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
</script>
<script type="text/x-python" data-part="starter">
old_of = {new: old for old, new in OLD.items()}
worth = 1                                       # what an outdated page counts: try 0, 1, 2

def generous(q):
    return {**grades_for(q), **{old_of[a]: worth for a in q["answers"] if a in old_of}}

questions = [q for q in QUESTIONS if any(a in old_of for a in q["answers"])]
print(len(questions), "questions have an outdated twin of their answer")
for name, find in (("BM25", by_words), ("meaning", by_meaning)):
    before, after = (mean(ndcg_at_k(find(q["text"]), g(q), 3) for q in questions) for g in (grades_for, generous))
    print(f"{name:8} nDCG@3   outdated = 0: {before:.2f}   outdated = {worth}: {after:.2f}")
</script>
</py-cell>

On those five questions BM25 rises from 0.60 to 0.71 and meaning from 0.82 to 0.88. A team that optimises the second number is rewarded for serving outdated pages. So write the labelling rule down before anyone labels, with the hard cases in it: outdated, right product but wrong model, right topic but no answer. For a chat model, "looks right and is wrong" deserves the lowest label you have.

### Questions that nobody can answer

"Who won the football match yesterday?" has no relevant document. Recall is then 0 divided by 0. Python raises `ZeroDivisionError`. You could count it as 0, count it as 1, or skip the question. Each choice moves the average, so find out which one your library makes. Keep these questions in their own list and measure something else on them: how often the system correctly says that it has nothing. [Saying "I don't know"](#/l/9-rag/saying-i-dont-know) does that.

### MAP, in one paragraph

You will meet **MAP**, mean average precision, in older papers. For one question, take the precision at each position where a relevant document sits, and average those values. With relevant documents at positions 1 and 4, precision is 1/1 and 2/4, so the average is 0.75. Then take the mean over questions. It sees the order and all relevant documents, but only yes-or-no labels. With one relevant document per question it equals the reciprocal rank.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Recall is 1.0 for every search | k is close to the size of the collection, or the questions are too easy | Score an alphabetical list with the same k |
| nDCG is high, users complain | The ideal was taken from the returned documents | Score a ranking that misses the answer: it must not be 1 |
| A new search scores lower and looks better by eye | Its good results were never labelled | Count unlabelled documents in its first k |
| Every score is 0 | Ids do not match: `"17"` against `17`, or a piece's id against its document's | Print one ranking beside its label |
| Recall above 1 | The same document returned twice and counted twice | Remove duplicates first |
| The score changes between runs, the code does not | Equal scores in unstable order | Break ties by id |
| MRR went up, recall@k went down | Fewer questions answered, but those are nearer the top | Print the questions that changed |

If your documents are cut into pieces, decide first whether a piece or a document is the unit. Three pieces of the same page in the first three are one document.

### Interview questions

**Which metric for a RAG system?** Recall@k with k set to what the model is given, because a missing document cannot be repaired later. Beside it nDCG or MRR, because the order starts to matter as soon as you cut the list. And separate measures for the answer.

**Your recall@10 is 0.95. Is that good?** Ask four things: how many documents exist, how many questions, where the labels came from, and what a simple baseline scores. 0.95 on 20 questions is one miss.

**MRR against nDCG?** MRR looks at the first relevant document and nothing after it. nDCG uses graded labels and the whole top k. With one relevant document per question they rank systems much alike and differ in how hard they punish position 2.

**A new search improves nDCG by 0.02. Do you ship it?** First which questions moved, and how many. Then whether the split of wins and losses could be luck. Then cost and latency.

**How do you get labels without a labelling team?** Take real questions from logs, put the results of all candidate searches together, hide which search found what, and judge by a written rule. A language model can help at volume once you have checked it against people.

**When does offline improvement not show online?** When the questions are not what users ask, when k differs from the product's, or when the answer step was the weak one.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="recall@k: in the first k; MRR: how far down the first; nDCG: whole order with graded labels">

One line each: what do recall@k, reciprocal rank and nDCG@k ask?

<div slot="answer">

Recall@k: which share of the relevant documents is in the first k? Reciprocal rank: 1 divided by the position of the first relevant one. nDCG@k: how good is the whole order, using graded labels, compared with the best possible order?

</div>
</recall-q>
<recall-q id="r2">

A model is given 5 documents. Someone shows you recall@50 = 0.99. What do you say?

<div slot="answer">

The model never sees documents 6 to 50. Ask for recall@5. A large k makes almost any search look good: in the handbook, an alphabetical list has recall@25 of 1.

</div>
</recall-q>
<recall-q id="r3">

Labels were made from the results of the old search. Why is a new search at a disadvantage, and what is the repair?

<div slot="answer">

A document nobody judged counts as wrong, and questions the old search failed were dropped. Judge the pooled results of all searches, without showing whose they are, and keep the failed questions.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="manning-ir-book-ranked-evaluation,beir-paper-2021,sklearn-ndcg-score,anthropic-contextual-retrieval"></res-list>
