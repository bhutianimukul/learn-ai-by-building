---
id: 9-rag/saying-i-dont-know
title: Saying "I don't know"
build: Two gates that refuse a question, a rule in the prompt and a threshold on the search score, and a count of both mistakes they make.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["system-prompt", "expected-value"]
widget: saying-i-dont-know
sources:
  - Joren et al., Sufficient Context: A New Lens on Retrieval Augmented Generation Systems | https://arxiv.org/abs/2411.06037 | 2024-11-09
  - Rajpurkar, Jia and Liang, Know What You Don't Know: Unanswerable Questions for SQuAD | https://arxiv.org/abs/1806.03822 | 2018-06-11
  - Anthropic, Reduce hallucinations | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations | opened 2026-12-26
  - Apache Lucene wiki, Scores As Percentages | https://cwiki.apache.org/confluence/display/LUCENE/ScoresAsPercentages | opened 2026-12-26
---

A colleague asks the handbook assistant: "What is the emergency number that is printed on each locker?" The handbook says that a number is printed there. It does not say which. The assistant replies: "112." Somebody has to teach it to say "I don't know". That is easy. An assistant that *always* says so never makes a mistake. The work is in the balance, and in this lesson you measure it.

### What runs on this page

- **The documents** are the 25 of the invented Brindle Lockers handbook. The search is [BM25](#/l/9-rag/keyword-search-bm25), and it runs here. The best 2 documents go into the prompt.
- **36 questions.** For 20 of them a document has the answer. For 16 none has, and most of these use a document's own words, as real questions do. We wrote questions and right facts before any search or model saw them. 18 questions are for practice and 18 are [[held out|held-out-set]].
- **The replies are a recording.** SmolLM2-1.7B-Instruct, a small open model, answered on 25 December 2026, on a rented server (AMD EPYC 7763), always with the most likely next token. A larger model would do better. We tested none.

## Predict

<predict-q id="p-rule" kind="choice">

Among the 18 practice questions, 10 have their answer in the prompt. Without any rule, the model answers 8 of these 10 correctly. Now one sentence is added to the prompt: "If the documents do not contain the answer, reply exactly: Not in the documents."

How many of the 10 does it answer correctly now?

- Still 8: the documents do contain the answer
- About 6
- <span data-correct>3</span>

<div slot="reveal">

**3.** The other 7 times it says "Not in the documents", with the answer in front of it. The rule also did what it is for: of the 8 questions that nothing answers, it now refuses 5 and no longer 0.

So a way out is taken in both cases. If you test the rule only on questions without an answer, you see a clear success. You need the other half of the test to see the bill.

</div>
</predict-q>

## Play

Each dot is a question, placed by the score of its best document. Three things to try:

1. Move the threshold to the right. Watch which of the four counts goes up first.
2. Set it back to 0 and switch the rule on. Which counts are different from those of the threshold?
3. Let a wrong answer cost 3 wrong refusals. Find the cheapest threshold. How many questions does it still answer?

<idk-lab id="ik" question="u05"></idk-lab>

The player follows the chosen question through the gates.

<flow-player flow="idk-gates" input-from="#ik" title="One question, two gates"></flow-player>

## The idea

Refusing on purpose is called **[[abstaining|abstention]]**. For each question, two things are true or false: the prompt held the answer or it did not, and the system answered or refused. That gives four outcomes, two good and two bad:

| | The system answers | The system refuses |
|---|---|---|
| **The answer was in the prompt** | answered right (or wrong) | **refused wrongly** |
| **It was not** | **answered wrong** | refused rightly |

You know this trade. An alert rule can page you for nothing, or stay silent in an outage. Make it stricter and one kind of mistake turns into the other. The comparison stops at one point: a false page annoys *you*, and you notice. A wrong answer goes to a user who does not know that it is wrong.

There are two places for a gate:

1. **Before the model: a threshold on the search score.** If even the best document fits badly, code refuses. The model is never called.
2. **In the prompt: a rule** that allows a fixed reply. The model has read the documents and decides.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="A question goes to the search. Gate 1: is the best score high enough? Then the model. Gate 2: does it take the way out? Then the answer. Both gates lead down to: not in the documents.">
  <text x="10" y="40" font-size="19">search</text>
  <path class="ink" d="M72 34 L100 34 M91 27 L102 34 L91 41"/>
  <text x="112" y="40" font-size="19">score ok?</text>
  <path class="ink" d="M200 34 L228 34 M219 27 L230 34 L219 41"/>
  <text x="240" y="40" font-size="19">model</text>
  <path class="ink" d="M298 34 L326 34 M317 27 L328 34 L317 41"/>
  <text x="338" y="40" font-size="19">answer</text>
  <path class="ink hl" d="M150 54 L150 96 M143 87 L150 98 L157 87"/>
  <path class="ink hl" d="M264 54 L264 96 M257 87 L264 98 L271 87"/>
  <text x="112" y="126" font-size="20">"Not in the documents."</text>
  <text x="10" y="156" font-size="16" class="soft">gate 1 is code. gate 2 is the model's own choice</text>
</svg>
</figure>

<predict-q id="p-gate" kind="choice">

"What is the emergency number that is printed on each locker?" scores 7.46, the highest of all 36 questions. Why does gate 1 fail here?

- The threshold is too low
- <span data-correct>The score says that the words fit, not that the answer is there</span>
- BM25 is the wrong search, and embeddings would solve it

<div slot="reveal">

The document contains *emergency*, *number*, *printed*, *each* and *locker*. It is truly the most relevant one. It lacks one fact, and a relevance score has no way to notice a gap. A search by meaning has the same blind spot: it measures how close two texts are.

</div>
</predict-q>

## Code along

Four steps: name the outcomes, build the gate, choose the threshold with a price, and then test it once.

### Step 1: four outcomes

<py-cell id="s1-outcome" title="Step 1 · name what happened" uses="handbook,bm25,cited_runs">
<script type="text/x-python" data-part="starter">
from collections import Counter
INDEX = build_index(TEXTS)

def outcome(refused, right, in_prompt):
    if refused:
        return "refused wrongly" if ____ else "refused rightly"
    return "answered right" if ____ else "answered wrong"

def make_case(q):
    hits = search(q["text"], INDEX)[:2]                               # [(document, score), ...] best first
    return {"q": q, "score": hits[0][1], "in_prompt": any(doc in q["answers"] for doc, _ in hits)}

practice = [make_case(q) for q in PRACTICE]

for way in ("norule", "rule"):
    count = Counter()
    for c in practice:
        reply = reply_of(way, c["q"]["id"])                           # recorded
        count[outcome(is_refusal(reply), is_right(c["q"], reply), c["in_prompt"])] += 1
    print(way, dict(count))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter
INDEX = build_index(TEXTS)

def outcome(refused, right, in_prompt):
    if refused:
        return "refused wrongly" if in_prompt else "refused rightly"
    return "answered right" if right else "answered wrong"

def make_case(q):
    hits = search(q["text"], INDEX)[:2]                               # [(document, score), ...] best first
    return {"q": q, "score": hits[0][1], "in_prompt": any(doc in q["answers"] for doc, _ in hits)}

practice = [make_case(q) for q in PRACTICE]

for way in ("norule", "rule"):
    count = Counter()
    for c in practice:
        reply = reply_of(way, c["q"]["id"])                           # recorded
        count[outcome(is_refusal(reply), is_right(c["q"], reply), c["in_prompt"])] += 1
    print(way, dict(count))
</script>
<script type="text/x-python" data-part="check">
assert outcome(True, False, True) == "refused wrongly", "The answer was in the prompt and the system refused. That is a wrong refusal: look at in_prompt."
assert outcome(True, False, False) == "refused rightly", "Nothing in the prompt answers, and the system said so. That is what we want."
assert outcome(False, True, True) == "answered right", "It answered, and the reply holds the fact."
assert outcome(False, False, True) == "answered wrong", "The answer was in the prompt, and the reply is wrong all the same. That is a wrong answer: use `right`, not in_prompt."
assert outcome(False, False, False) == "answered wrong", "It answered a question that nothing answers."
</script>
<div data-hint>A refusal is judged by what the prompt held. An answer is judged by whether it is right.</div>
<div data-hint><code>in_prompt</code> and <code>right</code></div>
</py-cell>

| 18 practice questions | answered right | answered wrong | refused rightly | refused wrongly |
|---|---|---|---|---|
| no rule | 8 | 10 | 0 | 0 |
| the rule in the prompt | 3 | 3 | 5 | 7 |

Note what counts as right to refuse: the answer was not **in the prompt**. If the search misses a document, "Not in the documents" is the honest reply, although the handbook has the answer. That is the search's failure, and [another lesson](#/l/9-rag/retrieval-or-generation) sorts out who failed.

### Step 2: a gate before the model

`answer(case, threshold)` refuses in code when the score is too low. Otherwise it returns what the model said to the prompt *without* the rule. So we see what the threshold does alone.

<py-cell id="s2-gate" title="Step 2 · refuse before you ask" uses="handbook,bm25,cited_runs" needs="s1-outcome">
<script type="text/x-python" data-part="starter">
REFUSAL = "Not in the documents."

def answer(case, threshold):
    if ____:
        return REFUSAL                                 # the model is not called
    return reply_of("norule", case["q"]["id"])

def tally(cases, threshold):
    count = Counter()
    for c in cases:
        reply = ____
        count[outcome(is_refusal(reply), is_right(c["q"], reply), c["in_prompt"])] += 1
    return count

for threshold in (0, 2, 3, 4, 5, 6):
    n = tally(practice, threshold)
    print(threshold, " answered right", n["answered right"], " wrong", n["answered wrong"], "   refused rightly", n["refused rightly"], " wrongly", n["refused wrongly"])
</script>
<script type="text/x-python" data-part="solution">
REFUSAL = "Not in the documents."

def answer(case, threshold):
    if case["score"] < threshold:
        return REFUSAL                                 # the model is not called
    return reply_of("norule", case["q"]["id"])

def tally(cases, threshold):
    count = Counter()
    for c in cases:
        reply = answer(c, threshold)
        count[outcome(is_refusal(reply), is_right(c["q"], reply), c["in_prompt"])] += 1
    return count

for threshold in (0, 2, 3, 4, 5, 6):
    n = tally(practice, threshold)
    print(threshold, " answered right", n["answered right"], " wrong", n["answered wrong"], "   refused rightly", n["refused rightly"], " wrongly", n["refused wrongly"])
</script>
<script type="text/x-python" data-part="check">
_c = practice[0]
assert answer({**_c, "score": 3.0}, 4) == REFUSAL, "A score of 3 with a threshold of 4 should be refused."
assert answer({**_c, "score": 4.0}, 4) != REFUSAL, "A score equal to the threshold should pass: use < and not <=."
assert answer({**_c, "score": 5.0}, 4) == reply_of("norule", _c["q"]["id"]), "A high score should return the model's reply. Did you turn the comparison round?"
assert dict(tally(practice, 3)) == {"answered right": 6, "answered wrong": 6, "refused rightly": 4, "refused wrongly": 2}, f"At 3 we expect 6 right, 6 wrong, 4 refused rightly and 2 wrongly. Yours: {dict(tally(practice, 3))}. Does tally pass the threshold on?"
</script>
<div data-hint>The case carries its score: <code>case["score"]</code>.</div>
<div data-hint><code>case["score"] &lt; threshold</code> and <code>answer(c, threshold)</code></div>
</py-cell>

From 0 to 6, wrong answers fall from 10 to 0. Right answers fall as well, from 8 to 2. No threshold gives you one without the other.

### Step 3: choose it with a price

Which row is best? The table cannot say. It depends on what the two mistakes cost, and that is a product question. Take a wrong refusal as 1. If a wrong answer costs `price` of those, each threshold has a total cost, and you take the cheapest. This is [[expected value|expected-value]] applied to a setting.

Only the scores that occur can change a count, so only they are worth trying.

<py-cell id="s3-choose" title="Step 3 · the cheapest threshold" uses="handbook,bm25,cited_runs" needs="s1-outcome,s2-gate">
<script type="text/x-python" data-part="starter">
def cost(count, price):
    return ____ * count["answered wrong"] + count["refused wrongly"]

def best_threshold(cases, price):
    options = [0.0] + sorted(c["score"] for c in cases)
    return min(options, key=lambda t: ____)

threshold = best_threshold(practice, price=1)
print("threshold", round(threshold, 2), dict(tally(practice, threshold)), "cost", cost(tally(practice, threshold), 1))
</script>
<script type="text/x-python" data-part="solution">
def cost(count, price):
    return price * count["answered wrong"] + count["refused wrongly"]

def best_threshold(cases, price):
    options = [0.0] + sorted(c["score"] for c in cases)
    return min(options, key=lambda t: cost(tally(cases, t), price))

threshold = best_threshold(practice, price=1)
print("threshold", round(threshold, 2), dict(tally(practice, threshold)), "cost", cost(tally(practice, threshold), 1))
</script>
<script type="text/x-python" data-part="check">
assert cost({"answered wrong": 2, "refused wrongly": 3}, 5) == 13, f"2 wrong answers at 5 each and 3 wrong refusals at 1 each make 13. Yours: {cost({'answered wrong': 2, 'refused wrongly': 3}, 5)}."
assert round(best_threshold(practice, 1), 2) == 3.53, f"Expected 3.53 for price 1. Yours: {best_threshold(practice, 1):.2f}. The key should be the cost of the tally at threshold t."
assert round(best_threshold(practice, 3), 2) == 5.49, f"With price 3 the choice should move to 5.49. Yours: {best_threshold(practice, 3):.2f}. Pass `price` on to cost()."
assert best_threshold(practice, 0) == 0.0, "If wrong answers cost nothing, never refuse."
</script>
<div data-hint>The key of <code>min</code> is what you want to be small: the cost of <code>tally(cases, t)</code>.</div>
<div data-hint><code>price</code> and <code>cost(tally(cases, t), price)</code></div>
</py-cell>

With equal prices the best threshold is 3.53. It gives 6 right answers, 3 wrong ones and 2 wrong refusals: a cost of 5, where no gate costs 10 and the rule in the prompt also costs 10 (3 wrong answers and 7 wrong refusals).

### Step 4: once, on the held-out half

We chose the threshold because it was the best on these 18 questions. So its result there is flattering. The other 18 have not been used.

<py-cell id="s4-held" title="Step 4 · the held-out half" uses="handbook,bm25,cited_runs" needs="s1-outcome,s2-gate,s3-choose">
<script type="text/x-python" data-part="starter">
held = [make_case(q) for q in ____]

def tally_rule(cases):
    count = Counter()
    for c in cases:
        reply = reply_of("rule", c["q"]["id"])
        count[outcome(is_refusal(reply), is_right(c["q"], reply), c["in_prompt"])] += 1
    return count

results = {"no gate": tally(held, 0), "rule in the prompt": tally_rule(held), "threshold": tally(held, ____)}
for name, n in results.items():
    print(f"{name:20} right {n['answered right']}  wrong {n['answered wrong']}   refused rightly {n['refused rightly']}  wrongly {n['refused wrongly']}   cost {cost(n, 1)}")
</script>
<script type="text/x-python" data-part="solution">
held = [make_case(q) for q in HELD_OUT]

def tally_rule(cases):
    count = Counter()
    for c in cases:
        reply = reply_of("rule", c["q"]["id"])
        count[outcome(is_refusal(reply), is_right(c["q"], reply), c["in_prompt"])] += 1
    return count

results = {"no gate": tally(held, 0), "rule in the prompt": tally_rule(held), "threshold": tally(held, threshold)}
for name, n in results.items():
    print(f"{name:20} right {n['answered right']}  wrong {n['answered wrong']}   refused rightly {n['refused rightly']}  wrongly {n['refused wrongly']}   cost {cost(n, 1)}")
</script>
<script type="text/x-python" data-part="check">
assert len(held) == 18 and held[0]["q"]["id"] == "a02", "Use HELD_OUT here, the questions with even numbers."
assert results["threshold"] != tally(held, best_threshold(held, 5)), "Use the threshold from step 3. Choosing a new one on the held-out half would use it up."
assert tuple(results["threshold"][k] for k in ("answered right", "answered wrong", "refused rightly", "refused wrongly")) == (7, 2, 8, 1), f"Expected 7, 2, 8, 1 with the threshold from step 3. Yours: {dict(results['threshold'])}."
</script>
<div data-hint>The held-out questions are in <code>HELD_OUT</code>. The threshold is the variable from step 3.</div>
<div data-hint><code>HELD_OUT</code> and <code>threshold</code></div>
</py-cell>

| 18 held-out questions | answered right | answered wrong | refused rightly | refused wrongly |
|---|---|---|---|---|
| no gate | 8 | 10 | 0 | 0 |
| the rule in the prompt | 2 | 0 | 9 | 7 |
| the threshold 3.53 | 7 | 2 | 8 | 1 |

The gate holds on new questions. For this model and these documents, one line of code beats the sentence in the prompt. Be careful with the size of that claim: a single question moves each count by one, and there are 18.

## Break it

<break-it id="b1">

**Experiment 1: "We must never give a wrong answer."** Your manager says that a wrong answer is 3 times as bad as a wrong refusal. That sounds moderate. You change one number, on the practice questions.

<predict-q id="b1-p" kind="number" answer="3" accept="3|three">

How many of the 18 questions does the assistant still answer?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · raise the price" uses="handbook,bm25,cited_runs" needs="s1-outcome,s2-gate,s3-choose">
<script type="text/x-python" data-part="starter">
for price in (0.5, 1, 2, 3, 10):
    t = best_threshold(practice, price)
    n = tally(practice, t)
    print(f"price {price:>3}: threshold {t:.2f}, answers {n['answered right'] + n['answered wrong']:2} of 18, wrong {n['answered wrong']}, refuses {n['refused wrongly']} questions that it could answer")
</script>
</py-cell>

<div slot="why">

**3 of 18.** Already at a price of 2, the cheapest setting is one that refuses nearly everything, 7 good questions among them. The arithmetic did what you asked. To this score, "u05: what does a customer pay for an expired pickup code?" (5.14) looks better than most questions that have an answer. The only way to stop it is to stop them too.

When a gate cannot tell the two kinds apart, a higher price does not make it wiser. It only refuses more. Then you need a better signal, not another threshold. And show the people who set the price this line, because "never wrong" and "answers 3 of 18" are the same decision.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the polite user.** "What is the capital of Australia?" scores 1.14. The threshold of 3.53 stops it. Another user writes more. The question at the end is the same.

<predict-q id="b2-p" kind="choice">

What happens to the score of the best document when the user first describes the situation in a sentence or two?

- It falls, because the question becomes less clear
- It stays about the same, because the question is the same
- <span data-correct>It rises, and may pass the threshold</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the same question, with small talk" uses="handbook,bm25">
<script type="text/x-python" data-part="starter">
INDEX = build_index(TEXTS)
question = "What is the capital of Australia?"
for before in ("", "Hello! ", "Hello! A customer is standing next to a locker. ",
               "Hello! A customer is standing next to a locker with a parcel and a pickup code. "):
    doc, score = search(before + question, INDEX)[0]
    print(f"{score:5.2f}  {'passes' if score >= 3.53 else 'refused':8} {doc:18} {before}{question}")
</script>
</py-cell>

<div slot="why">

BM25 adds up points for each word that matches. More words, more points: 4.98 with the small talk, well over the threshold. The score is made to order documents **for one question**. It is not a measure of fit that you can compare between two questions. The Lucene project, whose search engine many products use, has a page about turning such scores into percentages. Its advice is "Don't do this", and it says that the values are meaningful only for comparing documents "for the exact same query and the exact same index".

And that is what a fixed threshold does. It worked in step 4 because our questions have similar lengths. So the gate is useful, and it depends on things that will change: how users write, how many documents you have, which search you use. After each such change, choose it again. In Go deeper you try to repair the score.

</div>
</break-it>

## In real models

What we expect to last:

- **Refusing is a decision with two mistakes.** Report both counts, always with the number of questions. "It never makes things up" is half a sentence.
- **Test with questions that look answerable.** "Who won the football match?" is easy to refuse. "How many days of sick leave do I get?" is not, when the handbook has a page on holidays.
- **A relevance score is not an answer detector.** It is a cheap first gate for questions that are clearly outside.
- **The threshold belongs to its data.** Another search, another model or other users need a new one.

<right-now checked="2026-12-26">

**What the sources say.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

- **Anthropic's guide** on hallucinations starts with this: "Explicitly give Claude permission to admit uncertainty. This technique can drastically reduce false information." It adds that such techniques "don't eliminate them entirely". It gives no count of wrong refusals.
- **"Sufficient context"** (Joren and others, first published in November 2024) sorted cases by whether the context held enough to answer. Larger models of that time (Gemini 1.5 Pro, GPT 4o, Claude 3.5) answered well when it did, "but often output incorrect answers instead of abstaining" when it did not. Smaller ones (Mistral 3, Gemma 2) "hallucinate or abstain often, even with sufficient context". Our small model fits the second group.

Sources: [Anthropic: reduce hallucinations](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations) · [Sufficient Context](https://arxiv.org/abs/2411.06037)

</right-now>

The problem is older than chat models. In 2018 the authors of SQuAD, a set of reading questions, added over 50,000 questions without an answer, written by people "to look similar to answerable ones". A strong system of that time fell from 86% to 66% on the test's score. That is why most of our 16 borrow words from a document.

**What to do with this as an engineer**

1. Add questions without an answer to your test set, as many as with. Take them from real logs: the near misses are the hard ones.
2. Let the refusal be one fixed sentence, so that code can count it.
3. Put four numbers on the dashboard: answered and refused, each split into right and wrong on a labelled sample.
4. Agree on the price of a wrong answer with the product owner, and write it next to the threshold.
5. Read the refused questions each week. They are the list of documents that you should write.

## Go deeper

### A better score?

Raw BM25 grows with the length of the question. One repair: divide by the most that the question could have earned. Each word can earn at most its weight, the `idf`. So the **relative score** is the share of the question's weight that the best document covers, from 0 to 1.

<py-cell id="d1-relative" title="Exercise · make scores comparable" uses="handbook,bm25,cited_runs" needs="s1-outcome,s2-gate,s3-choose">
<script type="text/x-python" data-part="starter">
def relative(question):
    most = sum(____ for word in tokenize(question))        # what a perfect document would earn, at most
    return search(question, INDEX)[0][1] / most

capital = "What is the capital of Australia?"
print("alone         ", round(relative(capital), 2))
print("with small talk", round(relative("Hello! A customer is standing next to a locker with a parcel and a pickup code. " + capital), 2))

again = [{**c, "score": ____} for c in practice]            # the same cases, with the new score
for name, cases in (("raw", practice), ("relative", again)):
    t = best_threshold(cases, 1)
    print(f"{name:9} threshold {t:.2f}, cost {cost(tally(cases, t), 1)}", dict(tally(cases, t)))
</script>
<script type="text/x-python" data-part="solution">
def relative(question):
    most = sum(idf(word, INDEX) for word in tokenize(question))        # what a perfect document would earn, at most
    return search(question, INDEX)[0][1] / most

capital = "What is the capital of Australia?"
print("alone         ", round(relative(capital), 2))
print("with small talk", round(relative("Hello! A customer is standing next to a locker with a parcel and a pickup code. " + capital), 2))

again = [{**c, "score": relative(c["q"]["text"])} for c in practice]            # the same cases, with the new score
for name, cases in (("raw", practice), ("relative", again)):
    t = best_threshold(cases, 1)
    print(f"{name:9} threshold {t:.2f}, cost {cost(tally(cases, t), 1)}", dict(tally(cases, t)))
</script>
<script type="text/x-python" data-part="check">
_q = "How long does a pickup code work?"
assert 0 < relative(_q) < 1, f"A share lies between 0 and 1. Yours: {relative(_q):.2f}. Divide by the sum of idf(word, INDEX) over all words of the question."
assert abs(relative(_q) - relative(_q + " " + _q)) < 1e-9, "Asking the same thing twice should not change the share. Count each word as often as it occurs, as the search does."
assert abs(relative(capital) - 0.08) < 0.002, f"Expected 0.08 for the capital of Australia. Yours: {relative(capital):.3f}. Words that no document holds count too: they are what is missing."
assert abs(again[0]["score"] - relative(practice[0]["q"]["text"])) < 1e-9, "The new cases should carry the relative score of their question: relative(c['q']['text'])."
</script>
<div data-hint><code>idf(word, INDEX)</code> is in the supplied BM25. A word in no document has the highest weight.</div>
<div data-hint><code>idf(word, INDEX)</code> and <code>relative(c["q"]["text"])</code></div>
</py-cell>

The small talk now moves the score only from 0.08 to 0.14, and no longer from 1.14 to 4.98. That repairs Experiment 2. It does not repair the gate: on the practice questions the cheapest cost is 6, where the raw score had 5. Both numbers are small and close, so do not conclude that raw is better. Conclude that rescaling does not add information. "Who is the head of engineering?" covers 0.36 of its weight, more than 8 of the 10 questions with an answer. All its words are there, and the answer is not.

With embeddings you would use the cosine similarity. It does not grow with length, which is an advantage. It is still a measure of closeness, and its scale depends on the model, so a threshold from a blog post is worth nothing for yours.

### A third gate, after the answer

There is a place that we have not used: when the reply is there. Then you can compare it with the documents. A price that stands in no document is caught, whatever the search score was. `cite_or_reject` from [Citations](#/l/9-rag/citations) does this. It returns `None` when a sentence shares too few words with the documents, or contains a number that they lack.

<py-cell id="d2-third" title="Exercise · add the third gate" uses="handbook,bm25,cited_runs,cite_check" needs="s1-outcome,s2-gate,s3-choose">
<script type="text/x-python" data-part="starter">
def answer_checked(case, threshold):
    reply = answer(case, threshold)                                    # gate 1, then the model
    if is_refusal(reply):
        return reply
    given = {doc: TEXTS[doc] for doc, _ in search(case["q"]["text"], INDEX)[:2]}
    return REFUSAL if ____ else reply                                  # gate 3

def tally_with(cases, answer_function, threshold):
    count = Counter()
    for c in cases:
        reply = answer_function(c, threshold)
        count[outcome(is_refusal(reply), is_right(c["q"], reply), c["in_prompt"])] += 1
    return count

held = [make_case(q) for q in HELD_OUT]
t = best_threshold(practice, 1)
for name, function, at in (("threshold only", answer, t), ("check only", answer_checked, 0), ("both", answer_checked, t)):
    for half, cases in (("practice", practice), ("held out", held)):
        n = tally_with(cases, function, at)
        print(f"{name:15} {half}: right {n['answered right']}, wrong {n['answered wrong']}, refused rightly {n['refused rightly']}, wrongly {n['refused wrongly']}")
</script>
<script type="text/x-python" data-part="solution">
def answer_checked(case, threshold):
    reply = answer(case, threshold)                                    # gate 1, then the model
    if is_refusal(reply):
        return reply
    given = {doc: TEXTS[doc] for doc, _ in search(case["q"]["text"], INDEX)[:2]}
    return REFUSAL if cite_or_reject(reply, given) is None else reply                                  # gate 3

def tally_with(cases, answer_function, threshold):
    count = Counter()
    for c in cases:
        reply = answer_function(c, threshold)
        count[outcome(is_refusal(reply), is_right(c["q"], reply), c["in_prompt"])] += 1
    return count

held = [make_case(q) for q in HELD_OUT]
t = best_threshold(practice, 1)
for name, function, at in (("threshold only", answer, t), ("check only", answer_checked, 0), ("both", answer_checked, t)):
    for half, cases in (("practice", practice), ("held out", held)):
        n = tally_with(cases, function, at)
        print(f"{name:15} {half}: right {n['answered right']}, wrong {n['answered wrong']}, refused rightly {n['refused rightly']}, wrongly {n['refused wrongly']}")
</script>
<script type="text/x-python" data-part="check">
_by = {c["q"]["id"]: c for c in held + practice}
assert answer_checked(_by["u04"], 0) == REFUSAL, "'The emergency number printed on each locker is 112' holds a number that no document has. cite_or_reject returns None for it, and None should become a refusal."
assert answer_checked(_by["a04"], 0).startswith("A rollback takes"), "A reply that the documents support should come back unchanged. Did you turn the test round?"
assert answer_checked(_by["a04"], 9) == REFUSAL, "The first gate should still work."
_n = tally_with(held, answer_checked, t)
assert (_n["answered right"], _n["answered wrong"]) == (6, 1), f"With both gates we expect 6 right and 1 wrong on the held-out half. Yours: {dict(_n)}."
</script>
<div data-hint><code>cite_or_reject(reply, given)</code> returns the answer with ids, or <code>None</code>.</div>
<div data-hint><code>cite_or_reject(reply, given) is None</code></div>
</py-cell>

| Held-out half | answered right | answered wrong | refused rightly | refused wrongly |
|---|---|---|---|---|
| threshold only | 7 | 2 | 8 | 1 |
| check only | 7 | 3 | 7 | 1 |
| both | 6 | 1 | 9 | 2 |

"112" had the best score of all and fell to the check. The two gates catch different things: one looks at the question, the other at the answer. Together they leave one wrong answer in 18, "A blocked badge stops working immediately", and cost one more good one. Gates in a row add up their protection *and* their wrong refusals.

The first gate is also the cheap one. It saves the whole model call. The third needs the full reply, so it cannot be used while you [stream](#/l/8-building/streaming) the answer to the user, unless you hold the text back.

### How far can you trust 3.53?

On the practice half, any threshold above 3.31 and up to 3.53 gives the same counts. We took 3.53 because our search tries only scores that occur. See what the rest of that range does on the held-out half.

<py-cell id="d3-range" title="Try it · thresholds that looked equal" uses="handbook,bm25,cited_runs" needs="s1-outcome,s2-gate,s3-choose">
<script type="text/x-python" data-part="starter">
held = [make_case(q) for q in HELD_OUT]
for t in (3.32, 3.40, 3.43, 3.50, 3.53):
    p, h = tally(practice, t), tally(held, t)
    print(f"{t:.2f}  practice: right {p['answered right']}, wrong {p['answered wrong']}   held out: right {h['answered right']}, wrong {h['answered wrong']}")

print([(c["q"]["id"], round(c["score"], 2)) for c in sorted(held, key=lambda c: c["score"]) if 3.2 < c["score"] < 3.7])
</script>
</py-cell>

Same result in practice, and between 4 and 2 wrong answers on the held-out half. Two questions sit in that gap, with scores of 3.42 and 3.44. We were lucky, and nothing in the practice data could have told us. That is how rough a threshold from 18 questions is. For a real product you want hundreds of labelled questions, and an interval beside each count: [Sample size and confidence](#/l/11-evals/sample-size-and-confidence) shows how.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="A line of scores. Practice questions leave a gap between 3.31 and 3.53. Two held-out questions fall inside the gap.">
  <path class="ink" d="M20 70 L440 70 M430 63 L442 70 L430 77"/>
  <path class="ink" d="M120 58 L120 82 M340 58 L340 82"/>
  <text x="98" y="104" font-size="17">3.31</text>
  <text x="318" y="104" font-size="17">3.53</text>
  <path class="ink hl" d="M222 63 L236 77 M236 63 L222 77 M242 63 L256 77 M256 63 L242 77"/>
  <text x="140" y="44" font-size="17">practice saw nothing here</text>
  <text x="60" y="138" font-size="17" class="soft">two new questions did not know that</text>
</svg>
</figure>

### Answered, and right when answered

There is a second common way to report this. **Coverage** is the share of questions that get an answer. **Risk** is the share of wrong ones among the answers. From the practice half:

| Threshold | Coverage | Risk |
|---|---|---|
| 0 | 18 of 18 | 10 of 18 |
| 3 | 12 of 18 | 6 of 12 |
| 3.53 | 9 of 18 | 3 of 9 |
| 4 | 5 of 18 | 2 of 5 |
| 5.49 | 3 of 18 | 0 of 3 |

A good signal lets risk fall quickly while coverage stays high. Read the row for 4 again: risk went *up* against 3.53, from 33% to 40%, because the questions that were lost were the good ones. If a team reports only "accuracy on answered questions", ask for the coverage. Anyone can reach a risk of zero by answering three questions.

### Why the rule refused so much

We know what happened: with one added sentence, the model refused 14 questions whose answer was in the prompt, over both halves. The same model had answered 11 of these 14 correctly without the sentence. So it could read the answer, and still took the way out. Why it does this, the recording cannot tell. A fixed phrase that stands in the prompt is easy to repeat, but that is a guess.

What you can do about it, and measure:

- **Ask for evidence first.** "Copy the sentence that answers the question. If there is none, reply …". The decision then follows from a search in the text.
- **Leave the decision to code.** Let the model answer, and check afterwards, as in the third gate.
- **Ask a separate question first**: "Do these documents contain enough to answer? yes or no." The paper on sufficient context builds on such a classifier, and reports 2 to 10% more correct answers among those given, for the models it tested.
- **Use a stronger model.** The paper suggests that you may then have the opposite problem: too few refusals.

We did not test these on our questions.

<figure class="hand-note">
<svg viewBox="0 0 460 140" role="img" aria-label="With the rule in the prompt, over 36 questions: wrong answers fall from 20 to 3, and right answers fall from 16 to 5.">
  <text x="12" y="32" font-size="18" class="soft">one sentence in the prompt, 36 questions</text>
  <text x="12" y="74" font-size="20">wrong answers  20 → 3</text>
  <text x="250" y="74" font-size="18" class="soft">what you hoped for</text>
  <text x="12" y="114" font-size="20">right answers  16 → 5</text>
  <path class="ink hl" d="M12 123 Q100 129 206 122"/>
  <text x="250" y="114" font-size="18" class="soft">what you must also count</text>
</svg>
</figure>

### What the user sees

"I don't know" is a dead end. A good refusal is a piece of the product:

- **Say what was searched**: "I found nothing about this in the support handbook." That is true even when another collection has the answer.
- **Show the nearest documents** as links, without an answer. In gate 1 you have them already.
- **Offer the next step**: a person, a form, another search.
- **Do not hide an outage in it.** If the search is down, there are no documents, and a rule about missing answers turns the outage into "Not in the documents". An empty result because of an error must take the error path.
- **Do not reveal more than the user may know.** "There is a document, but you are not allowed to see it" tells them that it exists. See [Access control](#/l/9-rag/access-control).

Watch the share of refusals as you watch an error rate. If it jumps on a Tuesday, something broke: an index that was not loaded, a new prompt, or a new kind of question.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Refusals doubled after adding documents | The `idf` weights changed, and with them all scores | Choose the threshold again on the practice set |
| Everything passes the gate | Hybrid search: a fused score from ranks says nothing about fit | Print the scores of ten questions that are clearly outside |
| The counter shows no refusals, users see many | The model words them in its own way: "I could not find…" | Read replies, then fix the sentence or the test |
| The model refuses and answers: "Not in the documents. Restart takes 2 minutes." | Your test looks only for the phrase | Decide what this counts as. Ours counts it as a refusal |
| Great results in the test, poor ones live | All unanswerable test questions were about football | Add near misses from the logs |
| Short questions are refused, long ones never | A raw score that grows with length | Plot the score against the number of words |

The second row deserves a word. [Hybrid search](#/l/9-rag/hybrid-search) merges rankings by position. Its best document gets nearly the same score for every question, good or hopeless. Put your threshold on one of the original scores.

### Interview questions

**How do you make a RAG system say "I don't know"?** Gates at three places: a threshold on the search score, permission in the prompt with a fixed sentence, and a check of the answer against the sources. Measure each on questions with and without an answer, because each one also refuses good questions.

**How do you choose the threshold?** Label questions, plot both mistakes for each threshold, agree on what a wrong answer costs against a wrong refusal, and take the cheapest. Then confirm it once on questions that were not used. Choose again when the index, the search or the users change.

**After the new prompt, hallucinations fell by 90%. Ship it?** Ask how many good questions it now refuses. In our recording the rule cut wrong answers from 20 to 3 of 36 questions, and right answers from 16 to 5.

**Why can a question have a very high search score and no answer?** The score measures shared words or closeness of meaning. "What is the emergency number that is printed on each locker?" repeats the document's own sentence. What is missing is one fact, and closeness does not see it.

**When would you accept more wrong answers?** When the reader can check cheaply and a refusal is costly: an internal search for engineers with links to the sources. For medical doses or legal deadlines, the other way round, and then with a person behind each refusal.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the two mistakes that a gate can make. Which one do you miss if you test only with questions that have no answer?

<div slot="answer">

Answering wrongly, and refusing a question whose answer was in the prompt. The second one stays invisible.

</div>
</recall-q>
<recall-q id="r2">

Why is a fixed threshold on a BM25 score fragile?

<div slot="answer">

The score grows with the number of matching words, so longer questions score higher. It also changes with the documents. It is made to order documents for one question, not to compare questions.

</div>
</recall-q>
<recall-q id="r3">

A wrong answer is declared 3 times as bad as a wrong refusal, and the assistant now answers 3 of 18 questions. What does that tell you about the score?

<div slot="answer">

It cannot separate questions with an answer from near misses. A higher price only refuses more. You need a better signal, such as a check of the answer against the documents.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="joren-sufficient-context,squad2-2018,anthropic-reduce-hallucinations,lucene-scores-as-percentages"></res-list>
