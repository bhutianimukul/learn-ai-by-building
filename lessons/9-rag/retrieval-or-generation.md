---
id: 9-rag/retrieval-or-generation
title: Measuring 3: did retrieval or generation fail?
build: A triage script that labels every wrong answer as a ranking miss, a retrieval miss or a generation error, and says how many answers each repair could win.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["eval-basics"]
widget: retrieval-or-generation
sources:
  - Barnett et al., Seven Failure Points When Engineering a Retrieval Augmented Generation System | https://arxiv.org/abs/2401.05856 | 2024-01-11
  - Joren et al., Sufficient Context: A New Lens on Retrieval Augmented Generation Systems (ICLR 2025) | https://arxiv.org/abs/2411.06037 | 2024-11-09, revised 2025-04-23
  - Hamel Husain and Shreya Shankar, AI Evals: Everything You Need to Know | https://hamel.dev/blog/posts/evals-faq/ | opened 2026-12-26
---

In [RAG from scratch](#/l/9-rag/rag-from-scratch) you asked one question of a wrong answer: was the right document in the prompt? That splits the blame in two. Now make it precise enough to plan work with. "The search failed" covers two failures with different repairs, and a list of wrong answers only helps when you know what each repair could win back.

You will build a **triage script**. Like triage on call, it does not repair anything. It sends each case to the right desk.

### What runs on this page

- **34 cases.** The 30 labelled questions of the invented Brindle Lockers handbook, and 4 that no document answers.
- **The rankings are computed here**, from recorded [[embeddings|embedding]].
- **The replies are a recording.** SmolLM2-1.7B-Instruct, a small open model, answered each question once on 25 December 2026, with the best 3 documents in its prompt. Whether a reply is right was decided by patterns written before that run. A stronger model would leave another mix of failures. The script would be the same.

## Predict

<predict-q id="p-pin" kind="choice">

A customer writes: "I never got the PIN to open my box." The handbook has the article. The search ranks it 5th of 25. The prompt takes the best 3. The model replies: "Not in the documents."

What needs repair?

- The model: it should have known
- <span data-correct>The order of the results: the article was found, and then cut off</span>
- The handbook: the article is missing

<div slot="reveal">

The article was found, at place 5, and the cut at 3 removed it. The model's reply is even correct about what it was given. This is a **ranking miss**, and it has cheap repairs: reorder the first results, or send more of them. Had the article been at place 20, reordering the first few would do nothing. That is why "the search failed" is not yet a diagnosis.

</div>
</predict-q>

## Play

You are the triage desk. The strip shows all 25 documents in ranked order. Three things to try:

1. Read the Friday question. Give it your label, then compare with the script.
2. Move the slider until the label of the same case changes. Did anything about the system get better?
3. Choose "How much does a locker cost to buy?" and label it.

<triage-lab id="tl" question="q20"></triage-lab>

The player sends the chosen case through the four gates of the script.

<flow-player flow="triage-gates" input-from="#tl" title="One case, gate by gate"></flow-player>

## The idea

Most search systems work in two cuts. A first search returns some [[candidates|candidate-pool]], here 5. Then the best few of them, here 3, go into the prompt. We call the first number *depth* and the second *k*. So a document can be lost at two places.

<figure class="hand-note">
<svg viewBox="0 0 460 210" role="img" aria-label="25 documents, cut to 5 candidates, cut to 3 in the prompt, then the reply. A document lost at the first cut is a retrieval miss, at the second cut a ranking miss, and a wrong reply after that is a generation error.">
  <text x="12" y="40" font-size="19">25 docs</text>
  <path class="ink" d="M84 34 L122 34 M113 27 L124 34 L113 41"/>
  <text x="134" y="40" font-size="19">best 5</text>
  <path class="ink" d="M190 34 L228 34 M219 27 L230 34 L219 41"/>
  <text x="240" y="40" font-size="19">best 3</text>
  <path class="ink" d="M296 34 L334 34 M325 27 L336 34 L325 41"/>
  <text x="346" y="40" font-size="19">reply</text>
  <path class="ink" d="M102 48 L102 84 M95 75 L102 86 L109 75"/>
  <path class="ink" d="M208 48 L208 124 M201 115 L208 126 L215 115"/>
  <path class="ink" d="M314 48 L314 84 M307 75 L314 86 L321 75"/>
  <text x="48" y="108" font-size="18">retrieval miss</text>
  <text x="150" y="148" font-size="18">ranking miss</text>
  <text x="258" y="108" font-size="18">generation error</text>
  <path class="ink hl" d="M146 156 Q200 162 252 155"/>
  <text x="12" y="192" font-size="16" class="soft">same wrong answer for the user. three different repairs.</text>
</svg>
</figure>

| Label | What happened | Where to work |
|---|---|---|
| **[[Retrieval miss\|retrieval-miss]]** | The right document is not among the candidates | Chunks, embeddings, [a second search](#/l/9-rag/hybrid-search), the wording of the query |
| **[[Ranking miss\|ranking-miss]]** | It is a candidate, below the cut | [Reranking](#/l/9-rag/reranking), or a larger k |
| **[[Generation error\|generation-error]]** | It was in the prompt, and the reply is wrong | The prompt, the model, what else is in the prompt |

What about a question that no document answers? The right reply is to say so. If the model invents an answer instead, the search is innocent: it is a generation error too.

The order of the questions matters. Think of a pipeline of services: you do not debug the third one before you have seen its input. First ask whether the reply is wrong at all. Then look at the input of the model. Only when that input was good may you blame the model. The comparison stops at one point: a service with a bad input usually logs an error, and a model writes a fluent sentence.

<predict-q id="p-refuse" kind="choice">

The right document is at place 8. Depth is 5, k is 3. The reply is a confident invention. Which label?

- Generation error, because the model made something up
- <span data-correct>Retrieval miss</span>
- Ranking miss

<div slot="reveal">

**Retrieval miss.** The model did behave badly, and you may note that. But repairing the model could at best turn an invention into "Not in the documents". The user would still have no answer. The label names the *first* thing that has to change.

</div>
</predict-q>

## Code along

Four steps. Already loaded: `CASES`, a list of 34 dictionaries. Each has `text`, `answers` (the ids of the documents that answer it, empty for four of them), `ranking` (all 25 ids, best first), `reply`, and `mark`.

### Step 1: where was the right document?

This function looks only at the search. It needs no reply, no model and no money.

<py-cell id="s1-place" title="Step 1 · the place of the right document" uses="handbook,bm25,handbook_vectors,two_searches,rag,rag_runs,triage">
<script type="text/x-python" data-part="setup">
by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
CASES = make_cases(QUESTIONS + NO_ANSWER, by_meaning, recorded, mark, FACTS, OLD_FACTS)
</script>
<script type="text/x-python" data-part="starter">
def place(ranking, answers, k=3, depth=5):
    if not answers:
        return "no source"                               # nothing in the handbook answers this
    positions = [ranking.index(a) + 1 for a in answers if a in ranking]
    best = min(positions, default=None)                  # None: the search did not return it at all
    if best is None or ____:                             # not among the candidates
        return "retrieval miss"
    if ____:                                             # it survived the second cut
        return "in the prompt"
    return "ranking miss"

for case in CASES:
    where = place(case["ranking"], case["answers"])
    if where != "in the prompt":
        print(f"{where:15} {case['text']}")
</script>
<script type="text/x-python" data-part="solution">
def place(ranking, answers, k=3, depth=5):
    if not answers:
        return "no source"                               # nothing in the handbook answers this
    positions = [ranking.index(a) + 1 for a in answers if a in ranking]
    best = min(positions, default=None)                  # None: the search did not return it at all
    if best is None or best > depth:                     # not among the candidates
        return "retrieval miss"
    if best <= k:                                        # it survived the second cut
        return "in the prompt"
    return "ranking miss"

for case in CASES:
    where = place(case["ranking"], case["answers"])
    if where != "in the prompt":
        print(f"{where:15} {case['text']}")
</script>
<script type="text/x-python" data-part="check">
_r = list("abcdefgh")
assert place(_r, []) == "no source", "With no answers in the handbook the result is 'no source'. Keep the first test as it was."
assert place(_r, ["c"]) == "in the prompt", f"Document c is at place 3 and k is 3, so it is in the prompt. You returned {place(_r, ['c'])!r}. Positions here start at 1, so place 3 counts: best <= k."
assert place(_r, ["d"]) == "ranking miss", f"Document d is at place 4: a candidate, but below the cut at 3. You returned {place(_r, ['d'])!r}."
assert place(_r, ["e"]) == "ranking miss", f"Document e is at place 5 and depth is 5, so it is still a candidate. You returned {place(_r, ['e'])!r}. Use best > depth for a retrieval miss."
assert place(_r, ["f"]) == "retrieval miss", f"Document f is at place 6, after the 5 candidates. You returned {place(_r, ['f'])!r}."
assert place(_r, ["zzz"]) == "retrieval miss", "A document that the search did not return at all is a retrieval miss."
assert place(_r, ["f"], k=3, depth=8) == "ranking miss", "Use the argument depth, not the number 5."
assert place(_r, ["d"], k=4, depth=8) == "in the prompt", "Use the argument k, not the number 3."
</script>
<div data-hint><code>best</code> is a position that starts at 1. The candidates are the places 1 to <code>depth</code>, and the prompt holds the places 1 to <code>k</code>.</div>
<div data-hint><code>best > depth</code>, then <code>best <= k</code></div>
</py-cell>

Three questions lose their document: one at the second cut, two at the first.

### Step 2: one label per case

Now the verdict and the place together. A right reply needs no cause. The mark that counts as right depends on the question: "right" when the handbook has the answer, "not found" when it does not.

<py-cell id="s2-triage" title="Step 2 · the label" uses="handbook,bm25,handbook_vectors,two_searches,rag,rag_runs,triage" needs="s1-place">
<script type="text/x-python" data-part="starter">
def triage(case, k=3, depth=5):
    wanted = "right" if case["answers"] else ____        # the good reply when nothing answers
    if case["mark"] == wanted:
        return "right"
    where = place(case["ranking"], case["answers"], k, depth)
    if where in ("ranking miss", "retrieval miss"):
        return ____                                      # the model never saw the document
    return ____                                          # it did, or there was none to see

for case in CASES[16:24] + CASES[-3:]:
    print(f"{triage(case):17} {case['text'][:44]:45} {case['reply'][:52]!r}")
</script>
<script type="text/x-python" data-part="solution">
def triage(case, k=3, depth=5):
    wanted = "right" if case["answers"] else "not found"        # the good reply when nothing answers
    if case["mark"] == wanted:
        return "right"
    where = place(case["ranking"], case["answers"], k, depth)
    if where in ("ranking miss", "retrieval miss"):
        return where                                     # the model never saw the document
    return "generation error"                            # it did, or there was none to see

for case in CASES[16:24] + CASES[-3:]:
    print(f"{triage(case):17} {case['text'][:44]:45} {case['reply'][:52]!r}")
</script>
<script type="text/x-python" data-part="check">
def _c(mark, answers, ranking="abcdefgh"):
    return {"mark": mark, "answers": answers, "ranking": list(ranking), "text": "t", "reply": "r"}
assert triage(_c("not found", [])) == "right", f"Nothing answers the question and the reply says so: that is right. You returned {triage(_c('not found', []))!r}. The wanted mark is \"not found\"."
assert triage(_c("right", ["a"])) == "right", "A reply with the mark 'right' to a question that has an answer needs no cause."
assert triage(_c("not found", ["h"])) == "retrieval miss", f"The document is at place 8 and the reply is a refusal. The model never saw the document: return where. You returned {triage(_c('not found', ['h']))!r}."
assert triage(_c("other", ["d"])) == "ranking miss", f"The document is at place 4. You returned {triage(_c('other', ['d']))!r}. Return the value of where, so that both kinds of miss keep their name."
assert triage(_c("not found", ["a"])) == "generation error", f"The document was at place 1 and the model said it was not there. You returned {triage(_c('not found', ['a']))!r}."
assert triage(_c("other", [])) == "generation error", f"No document answers and the model invented something: a generation error. You returned {triage(_c('other', []))!r}."
assert triage(_c("other", ["d"]), k=4) == "generation error", "Pass k and depth on to place."
</script>
<div data-hint>The marks are "right", "old", "not found" and "other". When nothing answers the question, which of them is the good one?</div>
<div data-hint><code>"not found"</code>, then <code>where</code>, then <code>"generation error"</code></div>
</py-cell>

### Step 3: count

<py-cell id="s3-count" title="Step 3 · all 34" uses="handbook,bm25,handbook_vectors,two_searches,rag,rag_runs,triage" needs="s1-place,s2-triage">
<script type="text/x-python" data-part="starter">
from collections import Counter

labels = Counter(____ for case in CASES)                 # one label per case
wrong = sum(labels.values()) - labels["right"]

for label, n in labels.most_common():
    print(f"{label:17} {n:2}  {'#' * n}")
print("wrong replies:", wrong)
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

labels = Counter(triage(case) for case in CASES)         # one label per case
wrong = sum(labels.values()) - labels["right"]

for label, n in labels.most_common():
    print(f"{label:17} {n:2}  {'#' * n}")
print("wrong replies:", wrong)
</script>
<script type="text/x-python" data-part="check">
assert sum(labels.values()) == 34, f"There are 34 cases, so the counts must add up to 34. Yours add up to {sum(labels.values())}."
assert labels["generation error"] == 16, f"16 cases are generation errors. You counted {labels['generation error']}. Count triage(case), not the mark or the place."
assert (labels["right"], labels["ranking miss"], labels["retrieval miss"]) == (15, 1, 2), f"Expected 15 right, 1 ranking miss and 2 retrieval misses. You have {dict(labels)}."
assert wrong == 19, f"34 cases less the 15 right ones leaves 19. You have {wrong}."
</script>
<div data-hint>You wrote the function in step 2. Call it on each case.</div>
<div data-hint><code>triage(case)</code></div>
</py-cell>

Of the 19 wrong replies, 16 are generation errors, 2 retrieval misses and 1 a ranking miss. The next sprint should not go to the search.

**Read before you believe it.** The script starts from the verdict, so a wrong verdict gives a wrong label. We read all 34 replies. One that is marked right is false: asked how to rotate an API key, the model invents a Settings page and sends the key by email, which the handbook forbids. The pattern saw the words "new key". The honest count is 14 right and 17 generation errors. [Faithfulness](#/l/9-rag/faithfulness) builds a check that catches it.

### Step 4: what could each repair win?

A count of failures is not yet a plan. Ask what happens if one part became *perfect* and the other stayed. That is an upper limit, a ceiling. It tells you which project cannot pay off.

<py-cell id="s4-ceiling" title="Step 4 · the ceiling of each repair" uses="handbook,bm25,handbook_vectors,two_searches,rag,rag_runs,triage" needs="s1-place,s2-triage,s3-count">
<script type="text/x-python" data-part="starter">
def ceilings(labels):
    now = labels["right"]
    return {"now": now,
            "perfect search": now + ____,                # every miss could become right
            "perfect generation": now + ____}

for name, n in ceilings(labels).items():
    print(f"{name:20} at most {n} of 34")

# A better search only delivers the document. The model still has to use it.
delivered = [c for c in CASES if place(c["ranking"], c["answers"]) == "in the prompt"]
used = sum(c["mark"] == "right" for c in delivered) / len(delivered)
print(f"\nThe model used a delivered document {used:.0%} of the time.")
print(f"3 more documents delivered: expect about {3 * used:.1f} more right replies, not 3.")
</script>
<script type="text/x-python" data-part="solution">
def ceilings(labels):
    now = labels["right"]
    return {"now": now,
            "perfect search": now + labels["ranking miss"] + labels["retrieval miss"],       # every miss could become right
            "perfect generation": now + labels["generation error"]}

for name, n in ceilings(labels).items():
    print(f"{name:20} at most {n} of 34")

# A better search only delivers the document. The model still has to use it.
delivered = [c for c in CASES if place(c["ranking"], c["answers"]) == "in the prompt"]
used = sum(c["mark"] == "right" for c in delivered) / len(delivered)
print(f"\nThe model used a delivered document {used:.0%} of the time.")
print(f"3 more documents delivered: expect about {3 * used:.1f} more right replies, not 3.")
</script>
<script type="text/x-python" data-part="check">
from collections import Counter as _Counter
_got = ceilings(_Counter({"right": 10, "ranking miss": 4, "retrieval miss": 2, "generation error": 7}))
assert _got["perfect search"] == 16, f"10 right, 4 ranking misses and 2 retrieval misses: a perfect search can reach 16. You have {_got['perfect search']}. Both kinds of miss belong to the search."
assert _got["perfect generation"] == 17, f"10 right and 7 generation errors: perfect generation can reach 17. You have {_got['perfect generation']}."
assert ceilings(_Counter({"right": 3}))["perfect search"] == 3, "With no misses, a perfect search changes nothing."
</script>
<div data-hint>Two labels belong to the search, and one to generation.</div>
<div data-hint><code>labels["ranking miss"] + labels["retrieval miss"]</code> and <code>labels["generation error"]</code></div>
</py-cell>

A perfect search reaches at most 18 of 34. Perfect generation reaches at most 31. And the 18 is generous: this model used a delivered document in 12 of 27 cases, so three more would give about one more right reply.

<figure class="hand-note">
<svg viewBox="0 0 460 180" role="img" aria-label="Three bars out of 34. Now 15 right. Perfect search at most 18. Perfect generation at most 31.">
  <text x="12" y="34" font-size="18">now</text>
  <path class="ink" d="M132 18 L264 18 L264 38 L132 38 Z"/>
  <text x="274" y="35" font-size="18">15</text>
  <text x="12" y="80" font-size="18">best search</text>
  <path class="ink" d="M132 64 L291 64 L291 84 L132 84 Z"/>
  <text x="301" y="81" font-size="18">18</text>
  <text x="12" y="126" font-size="18">best model</text>
  <path class="ink" d="M132 110 L405 110 L405 130 L132 130 Z"/>
  <text x="415" y="127" font-size="18">31</text>
  <path class="ink hl" d="M410 135 Q424 140 440 134"/>
  <text x="12" y="166" font-size="16" class="soft">of 34. ceilings, not forecasts.</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: move the line.** The difference between the two misses is `depth`, a number that we chose. Keep the system, the rankings and the replies. Change only that number.

<predict-q id="b1-p" kind="number" answer="0" accept="0|zero|none">

With depth 5 there are 2 retrieval misses. How many are there with depth 10?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · another depth" uses="handbook,bm25,handbook_vectors,two_searches,rag,rag_runs,triage" needs="s1-place,s2-triage">
<script type="text/x-python" data-part="starter">
from collections import Counter

for depth in (3, 5, 10, 25):
    n = Counter(triage(case, depth=depth) for case in CASES)
    print(f"depth {depth:2}   ranking miss {n['ranking miss']}   retrieval miss {n['retrieval miss']}   generation error {n['generation error']}")

print()
for case in CASES:
    if place(case["ranking"], case["answers"]) in ("ranking miss", "retrieval miss"):
        print("place", case["ranking"].index(case["answers"][0]) + 1, "|", case["text"])
</script>
</py-cell>

<div slot="why">

**None.** The three documents are at places 5, 8 and 8. With 10 candidates all three are ranking misses. With 3 candidates all three are retrieval misses. No answer got better or worse.

So the two names only mean something together with a depth, and the right depth is the one your next stage really gets. If a reranker reads 50 candidates, triage with 50. If there is no second stage, a miss is a miss. Write k and depth beside every report, or a colleague will "repair" the retrieval misses by editing a constant.

Notice what did not move: the 16 generation errors. That border does not depend on depth. It does depend on k, because k decides what is in the prompt.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: blame by document name.** Many teams log which *document* was found. Here are 16 other recorded replies, about two long documents. The documents were cut into chunks of 60 words by four chunkers, and the model got the best 3 chunks. In all 16 prompts there is a chunk of the right document. The script compares two rules: was the right *document* there, and was the *text that answers* there?

<predict-q id="b2-p" kind="choice">

12 of the 16 replies are wrong. Judged by document, all 12 are the model's fault. Judged by text, how many are?

- 12
- <span data-correct>9</span>
- 1

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the document or the text" uses="handbook_long,bm25,rag,rag_runs">
<script type="text/x-python" data-part="starter">
from collections import Counter

def blame(right, there):
    if right:
        return "right" if there else "lucky"
    return "generation error" if there else "not in the prompt"

by_document, by_text, whole_somewhere = Counter(), Counter(), 0
for name, chunker in CHUNKERS.items():
    chunks = {f"{doc}#{n}": text for doc, whole in LONG_DOCS.items() for n, text in enumerate(chunker(whole, 60))}
    index = build_index(chunks)
    for q in LONG_QUESTIONS:
        if q["id"] not in LONG_FACTS:
            continue
        best = [i for i, _ in search(q["text"], index)[:3]]
        right = mark(recorded(f"chunk-{name}/{q['id']}"), LONG_FACTS[q["id"]]) == "right"
        text_there = holds([chunks[i] for i in best], q)             # can a reader answer from these 3 chunks?
        by_document[blame(right, any(i.startswith(q["doc"]) for i in best))] += 1
        by_text[blame(right, text_there)] += 1
        if not text_there:
            whole_somewhere += holds(list(chunks.values()), q)       # would ALL chunks together be enough?

print("judged by document:", dict(by_document))
print("judged by text:    ", dict(by_text))
print("missing text that a larger k could bring:", whole_somewhere)
</script>
</py-cell>

<div slot="why">

**9.** In three wrong cases the right document was named in the log, and the sentence or table row that answers was not usable in any chunk. Three *right* replies change too: they are **lucky**. The model wrote the right number without a text that justifies it. By document, you would have counted them as proof that the system works.

The last line is the real lesson. For none of the six missing cases would more chunks help, not even all of them: the chunker had cut the evidence apart. That is neither ranking nor search. It is a fault from the day the index was built, and [chunking](#/l/9-rag/chunking) is where to repair it.

So judge by the passage, not by the document. Store the sentence that answers beside each test question, and look for it in the prompt.

</div>
</break-it>

## In real models

What we expect to last:

- **Verdict, then input, then model.** The order holds for any pipeline in which one stage feeds the next.
- **The search half of triage needs no model.** Run it on every change of the index.
- **Labels need a k, a depth and a definition of "there".** Report them together.
- **A ceiling is cheaper than a project.** Compute it first.

<right-now checked="2026-12-26">

**What published work says.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

- **Seven failure points** (Barnett and others, January 2024), from three case studies, names our labels in other words. "Missed the top ranked documents": the answer "did not rank highly enough to be returned". "Not in context": retrieved, but it "did not make it into the context". "Not extracted": it was there and the model "failed to extract out the correct answer".
- **Sufficient context** (Joren and others, ICLR 2025) splits errors by whether the prompt holds enough to answer. Their summary: larger models do very well when it does, but "often output incorrect answers instead of abstaining when the context is not". Smaller models "hallucinate or abstain often, even with sufficient context". Our recording is of the second kind.
- **The lucky row is real there too.** They report correct answers 35 to 62% of the time with insufficient context.
- **A widely read guide to evals** (Husain and Shankar) gives the same order: "debug retrieval first using IR metrics, then tackle generation quality using properly validated LLM judges". IR is information retrieval, the field of search.

Sources: [Seven failure points](https://arxiv.org/abs/2401.05856) · [Sufficient context](https://arxiv.org/abs/2411.06037) · [AI evals guide](https://hamel.dev/blog/posts/evals-faq/)

</right-now>

**What to do with this as an engineer**

1. Log for every answer: the question, the ids and places of all candidates, the exact prompt, the reply, and k and depth.
2. For your test questions, store the passage that answers, not only the document's name.
3. Read the replies yourself first, those marked right too. Repair the verdicts, then count.
4. Compute the ceilings. Work on the largest one, then measure again: the mix changes.
5. Keep the search half in CI. It is fast, free and gives the same result every time.

## Go deeper

### The four gates, and what they leave out

The script is a [[decision list|decision-list]]: tests in a fixed order, and the first that applies decides. That gives each case exactly one label, so the counts add up to the total and can go on a chart. The price is that a second fault stays hidden. "Is it safe to release on Friday evening?" is a retrieval miss, *and* its reply is an invention. After the search is repaired, the case may come back as a generation error. It would have been one all along.

Barnett's list has seven points. Four of them fit our gates, and three are failures that our marks cannot see:

| Failure point | Our label | Remark |
|---|---|---|
| 1 Missing content | none, or generation error if the model invents | The repair may be to write the document |
| 2 Missed the top ranked | retrieval miss | |
| 3 Not in context | ranking miss | Also when a step after the search drops text to save space |
| 4 Not extracted | generation error | |
| 5 Wrong format | not seen | A table was asked for and prose came |
| 6 Incorrect specificity | not seen | True, but too general or too detailed |
| 7 Incomplete | seen only when the fact itself is missing | |

Look at the first row. A question without a source, answered with "Not in the documents", counts as *right* in our table. For the user it is still a question without an answer. Report the number of such questions apart. It is a to-do list for whoever writes the documents, and no work on search or model will shorten it.

### Which kind of generation error?

16 cases with one label is still too coarse. A refusal, an outdated number and an invention need different repairs. The mark already knows the difference. Use it.

<py-cell id="d1-kinds" title="Exercise · split the generation errors" uses="handbook,bm25,handbook_vectors,two_searches,rag,rag_runs,triage" needs="s1-place,s2-triage">
<script type="text/x-python" data-part="starter">
from collections import Counter

def kind_of_error(case):
    if ____:                                             # there was nothing to answer from
        return "answered without a source"
    return {"not found": "refused", "old": ____, "other": "wrong or incomplete"}[case["mark"]]

kinds = Counter(kind_of_error(c) for c in CASES if triage(c) == "generation error")
for kind, n in kinds.most_common():
    print(f"{n:2}  {kind}")
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def kind_of_error(case):
    if not case["answers"]:                              # there was nothing to answer from
        return "answered without a source"
    return {"not found": "refused", "old": "used the old version", "other": "wrong or incomplete"}[case["mark"]]

kinds = Counter(kind_of_error(c) for c in CASES if triage(c) == "generation error")
for kind, n in kinds.most_common():
    print(f"{n:2}  {kind}")
</script>
<script type="text/x-python" data-part="check">
assert kind_of_error({"answers": [], "mark": "other"}) == "answered without a source", "A case with an empty list of answers is 'answered without a source'. The test is: not case['answers']."
assert kind_of_error({"answers": ["a"], "mark": "other"}) == "wrong or incomplete", "This case has a source, so it must not be caught by the first test."
assert kind_of_error({"answers": ["a"], "mark": "old"}) == "used the old version", "Name the kind for the mark 'old': \"used the old version\"."
assert dict(kinds) == {"refused": 11, "used the old version": 2, "wrong or incomplete": 2, "answered without a source": 1}, f"Expected 11 refused, 2 old, 2 wrong or incomplete, 1 without a source. You have {dict(kinds)}."
</script>
<div data-hint>For the four questions that nothing answers, <code>case["answers"]</code> is an empty list.</div>
<div data-hint><code>not case["answers"]</code> and <code>"used the old version"</code></div>
</py-cell>

| Kind | Cases | First thing to try |
|---|---|---|
| refused, with the answer in the prompt | 11 | A stronger model; a softer refusal rule, measured on both sides in [Saying "I don't know"](#/l/9-rag/saying-i-dont-know) |
| used the old version | 2 | Remove outdated text in code, before the prompt |
| wrong or incomplete | 2 | Read them. Two cases are no pattern |
| answered without a source | 1 | A check of the reply against the passages |

"Try" is meant literally. The label says where to look. That a stronger model would answer the 11 is a guess until you run it.

### The swap test

For a generation error, one question stays open. Did the model fail because it cannot do this, or because of what *else* was in the prompt? And for a miss: would a perfect search have been enough?

There is an experiment for both. Ask the same question again with only the passage that answers it in the prompt. Everything else stays: rules, model, settings. This is the **swap test**, and engineers know it as replacing a suspicious service with a stub that is always right.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="Swap test. Same question, only the right passage in the prompt. If it is right now, the input was the problem. If it is still wrong, the prompt or the model is.">
  <text x="12" y="34" font-size="20">same question, ONLY the right passage</text>
  <path class="ink hl" d="M150 42 Q250 49 344 41"/>
  <path class="ink" d="M130 58 L98 88 M98 74 L97 89 L112 88"/>
  <path class="ink" d="M286 58 L318 88 M304 88 L319 89 L318 74"/>
  <text x="26" y="112" font-size="19">right now</text>
  <text x="264" y="112" font-size="19">still wrong</text>
  <text x="26" y="138" font-size="17" class="soft">the input was the fault</text>
  <text x="264" y="138" font-size="17" class="soft">prompt or model</text>
</svg>
</figure>

Combine its result with the label you have. The function is small, and writing it makes you say what each combination means.

<py-cell id="d2-swap" title="Exercise · read the swap test" uses="triage">
<script type="text/x-python" data-part="starter">
def next_fix(label, right_with_best_passage):
    if label in ("ranking miss", "retrieval miss"):
        # The model never saw the passage. Now it did, and nothing else.
        return "search" if right_with_best_passage else ____
    if label == "generation error":
        # The passage was there before, among others. Now it is there alone.
        return ____ if right_with_best_passage else "prompt or model"
    return "nothing"

for label in ("ranking miss", "retrieval miss", "generation error", "right"):
    for result in (True, False):
        print(f"{label:17} swap {'right' if result else 'wrong':6} -> {next_fix(label, result)}")
</script>
<script type="text/x-python" data-part="solution">
def next_fix(label, right_with_best_passage):
    if label in ("ranking miss", "retrieval miss"):
        # The model never saw the passage. Now it did, and nothing else.
        return "search" if right_with_best_passage else "search and generation"
    if label == "generation error":
        # The passage was there before, among others. Now it is there alone.
        return "what else is in the prompt" if right_with_best_passage else "prompt or model"
    return "nothing"

for label in ("ranking miss", "retrieval miss", "generation error", "right"):
    for result in (True, False):
        print(f"{label:17} swap {'right' if result else 'wrong':6} -> {next_fix(label, result)}")
</script>
<script type="text/x-python" data-part="check">
_a, _b = next_fix("retrieval miss", False), next_fix("generation error", True)
assert next_fix("ranking miss", True) == "search", "The model answers once it gets the passage, so the search was the only fault."
assert "search" in _a and any(w in _a for w in ("generation", "model", "prompt")), f"The document was missed AND the model fails with the passage in hand. Both need work: \"search and generation\". You returned {_a!r}."
assert "else" in _b or "other" in _b, f"With the passage alone the model is right, with the other documents beside it the model is wrong. So the cause is \"what else is in the prompt\". You returned {_b!r}."
assert _b != next_fix("generation error", False), "The two results of the swap test must lead to different repairs."
assert next_fix("right", True) == "nothing", "A right reply needs no repair."
</script>
<div data-hint>First gap: the document was missed, and the model fails even with it. How many repairs are needed?</div>
<div data-hint>Second gap: only the other documents changed. <code>"search and generation"</code> and <code>"what else is in the prompt"</code></div>
</py-cell>

We have no recorded replies for this experiment, so the table shows how to read a result and no result. In your system it costs one call per wrong answer. Two cautions. A model that samples can be right the second time by chance, so ask several times, as in [repeated runs](#/l/11-evals/repeated-runs). And "right with the passage alone" does not say *which* neighbour did the harm. Put them back one by one.

### The search half, without a model

`place` never looks at a reply. So you can compare searches and values of k over all questions without a single call.

<py-cell id="d3-grid" title="Try it · two searches, four values of k" uses="handbook,bm25,handbook_vectors,two_searches,rag,rag_runs,triage">
<script type="text/x-python" data-part="starter">
from collections import Counter

by_words, by_meaning = make_searches(TEXTS, build_index, search, embed)
DEPTH = 10
for name, rank in (("words", by_words), ("meaning", by_meaning)):
    for k in (1, 3, 5, 10):
        n = Counter(place(rank(q["text"]), q["answers"], k, DEPTH) for q in QUESTIONS)
        print(f"{name:8} k={k:2}   in the prompt {n['in the prompt']:2}   ranking miss {n['ranking miss']:2}   retrieval miss {n['retrieval miss']}")
</script>
</py-cell>

At depth 10, search by meaning has no retrieval miss, and search by words has one: "The doors are frozen shut", where the article speaks of latches that stick. At k = 3 meaning delivers 27 and words 25. This is recall@k from [retrieval metrics](#/l/9-rag/retrieval-metrics), with the misses split by repair.

What the table cannot say: whether k = 10 gives better *answers*. It delivers all 30 documents and puts nine others beside each. Our replies were recorded at k = 3 only. A bucket that empties on paper is a promise, and the swap test or a new run has to keep it.

### How sure are these counts?

3 misses in 30 questions is 10%. With so few questions the true rate could be far from it: a 95% interval (the Wilson formula from [sample size and confidence](#/l/11-evals/sample-size-and-confidence)) runs from about 3% to 26%. The split 1 against 2 between the two kinds says nothing at all.

The large difference is safe to act on. 16 against 3 is not a matter of luck with these questions. So use small sets for big decisions, such as search or generation, and collect more wrong cases before you choose between two repairs of the same part. Wrong cases are what you need: 100 random questions with 95 right ones give you five.

There is a second bias. Our questions were written by the people who wrote the handbook. Real users ask about things that are not there. Expect more "no source" than 4 in 34, or fewer, but not the same.

### In production, without labels

Your test questions have known passages. Live traffic does not. Three ways, from cheap to dear:

1. **Sample and label.** Take 30 wrong answers a week, find the passage by hand and run the script. Often the finding *is* the diagnosis: if you cannot find it either, it is missing content.
2. **Signals that need no label.** Refusals, a low best score, a claim that no passage supports. They point at cases to read. They are not verdicts.
3. **A model as judge** of the question "can this be answered from this prompt?". Joren and others built such a rater and report 93% accuracy for it, on their own labelled set. Validate yours against your own labels before you believe its counts: see [LLM as judge](#/l/11-evals/llm-as-judge).

The third has a trap. Such a judge says whether *an* answer can be drawn from the prompt, and not whether it is the right one. With last year's refund policy in the prompt, the context is sufficient and the answer is wrong.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| Judge by document | Labels take seconds to write | It hides cut evidence and lucky replies |
| Judge by passage | The true input of the model | Labels break when the text is edited or cut anew. Search for the sentence, not for a chunk id |
| One label per case | Counts that add up | A second fault stays hidden until the first is repaired |
| Large depth in the report | Fewer "retrieval misses" | A flattering number, unless a later stage reads that far |

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Nearly all errors are blamed on the model | Judged by document name | Search for the answering sentence in the logged prompt |
| Retrieval misses vanish after a config change | depth was changed, not the search | Print k and depth beside the counts |
| The same case has another label on Tuesday | The index was rebuilt, or the log holds a new ranking with an old reply | Store ranking and reply in one record, with the index version |
| Every place is off by one | Positions start at 0 in one part and at 1 in another | A document at place 3 with k = 3 must be in the prompt |
| Counts add up to more than the number of cases | Two labels per case | First matching gate wins |
| A repaired search did not help the users | The misses became generation errors | Triage again after each repair |

### Interview questions

**An answer of your RAG system is wrong. What do you do first?** Check that it is wrong. Then open the logged prompt and look for the sentence that answers. If it is absent, find its place in the candidates: below the cut means ranking, outside means retrieval, nowhere means chunking or missing content. If it is present, look at generation.

**What separates a ranking miss from a retrieval miss?** Whether the passage reached the stage that reorders. It depends on the number of candidates, so the names need that number. The repairs differ: a reranker can move a candidate up, and cannot add one.

**You have one month: a better search, or a better model?** Compute the ceilings from a labelled set. Here a perfect search reaches 18 of 34 and perfect generation 31. Then discount: a delivered passage is not always used.

**Why not label by document id?** The document can be there while the passage is not. In our 16 long-document cases this moved 3 errors away from the model and showed that 3 of 4 right answers were lucky.

**Recall@k went up and answer quality stayed flat. Explain.** The new passages may be delivered and not used, or used to replace good neighbours. Triage both runs: the misses should have moved, and you will see where to.

**When is a wrong answer nobody's fault in the pipeline?** When no document holds the answer. The best the system can do is to say so, and the repair is to write the document.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

The right passage is at place 8. The search hands on 10 candidates, and the prompt takes 3. Which label, and which repair cannot help if only 5 candidates are handed on?

<div slot="answer">

A ranking miss. With 5 candidates it would be a retrieval miss, and reordering them could not help, because the passage is not among them.

</div>
</recall-q>
<recall-q id="r2">

In which order does the triage script ask its questions?

<div slot="answer">

Is the reply wrong? Does any document answer? Was it in the prompt? Was it among the candidates? The first gate that applies decides, and the model is blamed only when its input was good.

</div>
</recall-q>
<recall-q id="r3">

15 right, 3 misses, 16 generation errors. What is the most that a perfect search can reach, and why will it reach less?

<div slot="answer">

18 of 34. It only delivers the passages. The model must still use them, and this one did so in 12 of 27 cases.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="barnett-seven-failure-points,joren-sufficient-context,husain-shankar-evals-faq"></res-list>
