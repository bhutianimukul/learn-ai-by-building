---
id: 9-rag/project-document-assistant
title: Project: the document assistant
build: Version 1 of the portfolio service. It loads a handbook into two indexes at once, finds pages by words and by meaning, answers with a citation or refuses, and takes a new index live only after 30 labelled questions have been asked.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["embedding", "eval-basics"]
widget: project-document-assistant
sources:
  - Qdrant, Collections and collection aliases | https://qdrant.tech/documentation/concepts/collections/ | opened 2026-12-26
  - Dropbox, Building Dash: how RAG and AI agents help us meet the needs of businesses | https://dropbox.tech/machine-learning/building-dash-rag-multi-step-ai-agents-business-users | 2025-04-24
---

You have built the parts of this module one by one. Now they become one program: the assistant that answers the staff of Brindle Lockers, an invented company, from their handbook. It is version 1 of a service that grows through this course. Version 2 [gives it tools](#/l/10-agents/project-assistant-gets-an-agent), version 3 [an eval suite](#/l/11-evals/project-assistant-eval-suite), version 4 [takes it to production](#/l/12-production/project-assistant-in-production).

The parts are known. The new work is at the seams: what happens when one of them fails, and what stops a bad index.

### What runs on this page

- **The handbook has 25 pages.** We wrote them, the questions and the labels.
- **34 questions have a recorded vector.** 30 of them are labelled with the right page, and no page answers the other 4. On these the search runs with both halves.
- **36 other questions have a recorded reply** of a real small model, SmolLM2 with 1.7 billion parameters. It was given two pages each time. These questions have **no** vector, so for them the search uses words only. No answer on this page was written from pages that the joined search chose.
- **No model runs here**, and nothing was deployed.

## Predict

Version 1 reads 36 questions. The handbook answers 20 of them. It sends 21 answers, each with a citation that a code check has approved. The other 15 it refuses.

<predict-q id="p-right" kind="choice">

How many of the 21 answers are right?

- All 21. The check approved each citation
- <span data-correct>15</span>
- 9

<div slot="reveal">

**15.** Six are wrong, and each has a citation. "A blocked badge stops working immediately. [courier-accounts]" The page exists and talks about blocked badges. It says "within 5 minutes".

The check compares words. It stops much, and it does not make an answer true. You will count this yourself in step 4.

</div>
</predict-q>

## Play

Three things to try:

1. Ask **"How many days of holiday do I get?"**. Which half of the search found the right page?
2. Now switch the embedding service to **down**. What changes for this question, and what for all 30?
3. Pick a question with a recorded reply: **"What is the password of the secrets portal?"**. What did the model write, and what does the user read?

<doc-assistant id="da"></doc-assistant>

<flow-player flow="question-to-citation" input-from="#da" title="From a question to an answer with a source"></flow-player>

## The idea

There are two paths. One runs when the handbook changes, the other when somebody asks. They meet in one place: the live index.

<figure class="hand-note">
<svg viewBox="0 0 470 214" role="img" aria-label="Two paths. When pages change: pages, a new index, 30 questions, live. When somebody asks: question, two searches, two pages, model, check, answer or refusal. They meet at the live index.">
  <text x="12" y="30" font-size="19">when pages change</text>
  <text x="12" y="62" font-size="17">pages</text>
  <path class="ink" d="M58 56 L84 56 M76 50 L86 56 L76 62"/>
  <text x="94" y="62" font-size="17">new index</text>
  <path class="ink" d="M170 56 L196 56 M188 50 L198 56 L188 62"/>
  <text x="206" y="62" font-size="17">30 questions</text>
  <path class="ink" d="M298 56 L324 56 M316 50 L326 56 L316 62"/>
  <text x="336" y="62" font-size="19">live</text>
  <path class="ink hl" d="M332 70 Q350 75 370 69"/>
  <text x="12" y="122" font-size="19">when somebody asks</text>
  <text x="12" y="154" font-size="17">two searches</text>
  <path class="ink" d="M106 148 L132 148 M124 142 L134 148 L124 154"/>
  <text x="142" y="154" font-size="17">2 pages</text>
  <path class="ink" d="M202 148 L228 148 M220 142 L230 148 L220 154"/>
  <text x="238" y="154" font-size="17">model</text>
  <path class="ink" d="M286 148 L312 148 M304 142 L314 148 L304 154"/>
  <text x="322" y="154" font-size="17">check</text>
  <text x="12" y="198" font-size="17">out: a sentence and its page, or a refusal</text>
</svg>
</figure>

Each part comes from a lesson you can open again:

| Part | In version 1 | Lesson |
|---|---|---|
| Ingestion | one index object with both halves; embeds only new texts | [In sync](#/l/9-rag/keeping-an-index-in-sync) |
| [[Hybrid search|hybrid-search]] | BM25 and vectors, joined by position | [Hybrid search](#/l/9-rag/hybrid-search) |
| Citation | code adds the page and checks the words | [Citations](#/l/9-rag/citations) |
| [[Abstention]] | no support, no answer | [Saying "I don't know"](#/l/9-rag/saying-i-dont-know) |
| Retrieval eval | is the right page among the best 2? | [Measuring 1](#/l/9-rag/retrieval-metrics) |

*Ingestion* means everything between the source pages and a searchable index.

Two rules hold the parts together:

1. **A half that fails must not fail the whole, and must not be silent.** Without the embedding service the search still has words. The answer carries the word "words only".
2. **An index goes live as one piece, after a test.** You never edit the live one.

The second is how you deploy code: build beside, test, switch. The comparison stops at the test. A failed unit test points at a bug. A lost question may be the price of three won ones, so you need a limit and not a zero.

<predict-q id="p-two" kind="choice">

A teammate wants to update the word index at once, and the vectors each night, "since vectors are slow". What can go wrong in between?

- Nothing. Joining the two lists evens it out
- <span data-correct>A page exists in one half and not in the other</span>
- Only that the search gets slower

<div slot="reveal">

**The halves disagree.** A deleted page still comes back from the vectors, and its text is gone. A new page can be found by its words only. With one object that holds both, this state cannot exist.

</div>
</predict-q>

## Code along

Four steps. Replace each gap `____` and press **Run**.

### Step 1: load the handbook

An index here is a dictionary: the `texts`, the word index `words`, and one vector for each page, `rows`. `seen` keeps the vector of each text under the text's [[fingerprint]]. So a text that has not changed is never embedded twice.

`YESTERDAY` is the handbook one day earlier. Since then the refund page got a new text, and its old text was kept as a page of its own.

<py-cell id="s1-ingest" title="Step 1 · one index with two halves" uses="handbook,handbook_vectors,bm25,fusion,cite_check,cited_runs,assistant_docs">
<script type="text/x-python" data-part="starter">
def ingest(pages, live=None, embed=embed):
    """A new, complete index. The live one is only read."""
    texts = {p["id"]: full_text(p) for p in pages}
    known = live["seen"] if live else {}
    seen, calls = {}, 0
    for text in texts.values():
        key = key_of(text)                                # the fingerprint of this text
        if ____:                                          # is there a vector for it already?
            seen[key] = known[key]
        else:
            seen[key] = embed(text)
            calls += 1
    rows = {page: ____ for page, text in texts.items()}   # page id -> its vector
    return {"texts": texts, "words": build_index(texts), "rows": rows, "seen": seen, "calls": calls}

live = ingest(YESTERDAY)
new = ingest(DOCS, live)
print(f"yesterday: {len(live['texts'])} pages, {live['calls']} calls of the embedding model")
print(f"today:     {len(new['texts'])} pages, {new['calls']} call")
print(f"again:     {len(new['texts'])} pages, {ingest(DOCS, new)['calls']} calls")
</script>
<script type="text/x-python" data-part="solution">
def ingest(pages, live=None, embed=embed):
    """A new, complete index. The live one is only read."""
    texts = {p["id"]: full_text(p) for p in pages}
    known = live["seen"] if live else {}
    seen, calls = {}, 0
    for text in texts.values():
        key = key_of(text)                                # the fingerprint of this text
        if key in known:                                  # is there a vector for it already?
            seen[key] = known[key]
        else:
            seen[key] = embed(text)
            calls += 1
    rows = {page: seen[key_of(text)] for page, text in texts.items()}   # page id -> its vector
    return {"texts": texts, "words": build_index(texts), "rows": rows, "seen": seen, "calls": calls}

live = ingest(YESTERDAY)
new = ingest(DOCS, live)
print(f"yesterday: {len(live['texts'])} pages, {live['calls']} calls of the embedding model")
print(f"today:     {len(new['texts'])} pages, {new['calls']} call")
print(f"again:     {len(new['texts'])} pages, {ingest(DOCS, new)['calls']} calls")
</script>
<script type="text/x-python" data-part="check">
_asked = []
_fake = lambda text: _asked.append(text) or [float(len(text))]
_page = lambda i, t: {"id": i, "title": "T", "text": t}
_a = ingest([_page("a", "one"), _page("b", "three")], None, _fake)
assert _a["calls"] == 2, f"Two new texts need 2 calls. Yours made {_a['calls']}."
assert len(_asked) == 2, f"The model was really called {len(_asked)} times. Take the vector for rows out of seen, do not embed again."
assert _a["rows"] == {"a": [6.0], "b": [8.0]}, f"Each page needs the vector of its own text: seen[key_of(text)]. Yours: {_a['rows']}."
_b = ingest([_page("a", "one"), _page("b", "changed")], _a, _fake)
assert _b["calls"] == 1, f"One text of two changed, so 1 call. Yours made {_b['calls']}. Ask whether the key is in known."
_c = ingest([_page("new-name", "one")], _a, _fake)
assert _c["calls"] == 0 and set(_c["rows"]) == {"new-name"}, "The same text under another page id needs no call, and deleted pages must be gone from rows."
</script>
<div data-hint><code>known</code> is a dictionary: fingerprint → vector.</div>
<div data-hint><code>key in known</code>, and for a page <code>seen[key_of(text)]</code>.</div>
</py-cell>

Today two pages are different from yesterday, and only one call was made. The archived copy has a new id, but its text was already known.

Notice what is missing: a delete. The new index is built from the pages that exist, so a deleted page is simply not in it. For a large library you would patch the live index, and then deleting is work of its own.

### Step 2: search with one half or two

`vector_of(question)` returns `None` when the embedding service gives nothing. Here that happens when no vector was recorded. `by_words`, `by_meaning` and `fuse` are supplied.

<py-cell id="s2-retrieve" title="Step 2 · never fail, never hide it" uses="handbook,handbook_vectors,bm25,fusion,cite_check,cited_runs,assistant_docs">
<script type="text/x-python" data-part="setup">
index = ingest(DOCS)
</script>
<script type="text/x-python" data-part="starter">
def retrieve(index, question, k=2):
    """The best k pages, and how they were found."""
    lists, mode = [by_words(index, question)], "words only"
    vector = vector_of(question)
    if ____:                                              # did we get a vector?
        lists.append(by_meaning(index, vector))
        mode = ____
    return {"pages": fuse(lists)[:k], "mode": mode}

for question in ("How many days of holiday do I get?", "Until what time is chat open?"):
    print(question, retrieve(index, question))
</script>
<script type="text/x-python" data-part="solution">
def retrieve(index, question, k=2):
    """The best k pages, and how they were found."""
    lists, mode = [by_words(index, question)], "words only"
    vector = vector_of(question)
    if vector is not None:                                # did we get a vector?
        lists.append(by_meaning(index, vector))
        mode = "hybrid"
    return {"pages": fuse(lists)[:k], "mode": mode}

for question in ("How many days of holiday do I get?", "Until what time is chat open?"):
    print(question, retrieve(index, question))
</script>
<script type="text/x-python" data-part="check">
_h = retrieve(index, "How many days of holiday do I get?")
assert _h["mode"] == "hybrid", f"This question has a vector, so both halves worked: mode is \"hybrid\". Yours: {_h['mode']!r}."
assert _h["pages"] == ["annual-leave", "courier-accounts"], f"Expected annual-leave first, then courier-accounts. Yours: {_h['pages']}."
_w = retrieve(index, "Until what time is chat open?")
assert _w["mode"] == "words only", f"No vector for this one. Only words were used, and the mode must say so. Yours: {_w['mode']!r}."
assert _w["pages"] == ["support-hours", "empty-locker"], f"Without a vector the best two by words remain. Yours: {_w['pages']}."
</script>
<div data-hint>No vector is <code>None</code>. Test for exactly that.</div>
<div data-hint><code>if vector is not None:</code> and <code>mode = "hybrid"</code>.</div>
</py-cell>

Words alone put `deploy` and `freezing-weather` first for the holiday question. The vectors know that a holiday is annual leave.

### Step 3: thirty questions before it goes live

`found` returns the ids of the labelled questions whose right page is among the best 2. As a share, that is [[recall@2|recall-at-k]]. The gate then compares two *sets*. "One fewer" could hide five lost and four won.

`HALF` is an export that stopped after 15 pages and reported success.

<py-cell id="s3-gate" title="Step 3 · may this index go live?" uses="handbook,handbook_vectors,bm25,fusion,cite_check,cited_runs,assistant_docs" needs="s2-retrieve">
<script type="text/x-python" data-part="starter">
def found(index, k=2):
    """The ids of the questions whose right page is among the best k."""
    return {q["id"] for q in QUESTIONS if ____}           # q["answers"] is a list of page ids

def may_go_live(new, live, allowed=1):
    if len(new["texts"]) < 0.9 * len(live["texts"]):
        return False, f"{len(new['texts'])} pages, the live index has {len(live['texts'])}"
    lost = ____                                           # found before, and not any more
    return len(lost) <= allowed, f"{len(found(new))} of 30 found, lost: {', '.join(sorted(lost)) or 'nothing'}"

live, new = ingest(YESTERDAY), ingest(DOCS)
print("yesterday:    ", len(found(live)), "of 30")
print("today:        ", may_go_live(new, live))
print("half an export:", may_go_live(ingest(HALF), new), "It would find", len(found(ingest(HALF))))
</script>
<script type="text/x-python" data-part="solution">
def found(index, k=2):
    """The ids of the questions whose right page is among the best k."""
    return {q["id"] for q in QUESTIONS if set(q["answers"]) & set(retrieve(index, q["text"], k)["pages"])}

def may_go_live(new, live, allowed=1):
    if len(new["texts"]) < 0.9 * len(live["texts"]):
        return False, f"{len(new['texts'])} pages, the live index has {len(live['texts'])}"
    lost = found(live) - found(new)                       # found before, and not any more
    return len(lost) <= allowed, f"{len(found(new))} of 30 found, lost: {', '.join(sorted(lost)) or 'nothing'}"

live, new = ingest(YESTERDAY), ingest(DOCS)
print("yesterday:    ", len(found(live)), "of 30")
print("today:        ", may_go_live(new, live))
print("half an export:", may_go_live(ingest(HALF), new), "It would find", len(found(ingest(HALF))))
</script>
<script type="text/x-python" data-part="check">
_n = ingest(DOCS)
assert found(_n) != set(q["id"] for q in QUESTIONS), "All 30 found? Then the test is always true. Compare q[\"answers\"] with the pages that retrieve returns."
assert len(found(_n)) == 27, f"27 of 30 questions have their page among the best 2. Yours: {len(found(_n))}."
assert len(found(_n, 1)) == 21, f"With k=1 it is 21. Yours: {len(found(_n, 1))}. Pass k on to retrieve."
_ok, _why = may_go_live(ingest([p for p in DOCS if p["id"] != "error-e17"]), _n)
assert not _ok, "Without the page error-e17 three questions are lost, so the answer is no. lost = found(live) - found(new), in this order."
assert "q02" in _why and "q22" in _why, f"The reason should name the lost questions, among them q02 and q22. Yours: {_why}."
</script>
<div data-hint>Two sets share something when <code>set(a) & set(b)</code> is not empty.</div>
<div data-hint><code>found(live) - found(new)</code> is what the old one had and the new one lacks.</div>
</py-cell>

Yesterday 26, today 27 of 30. The half export would have found 15, and the gate stops it before it asks a single question.

Without the gate, that index goes live with the right page missing for half of the questions. The service then refuses politely, with status 200, and nobody sees an error.

### Step 4: a sentence with its page, or a refusal

`model(question, given)` plays the recorded reply, and `None` when there is none for exactly these pages. `cite_or_reject(reply, given)` returns the reply with the page behind each sentence, or `None` when a sentence has no support.

<py-cell id="s4-answer" title="Step 4 · cite or refuse" uses="handbook,handbook_vectors,bm25,fusion,cite_check,cited_runs,assistant_docs" needs="s2-retrieve">
<script type="text/x-python" data-part="starter">
def answer(index, question):
    hit = retrieve(index, question)
    given = {page: index["texts"][page] for page in hit["pages"]}
    if ____:                                              # nothing found: do not pay for a model call
        return {"answer": REFUSAL, "pages": [], "mode": hit["mode"]}
    reply = model(question, given)
    text = None if reply is None else ____                # the checked reply, or REFUSAL
    return {"answer": text, "pages": list(given), "mode": hit["mode"]}

for question in ("Until what time is chat open?", "What is the password of the secrets portal?",
                 "How fast does a blocked badge stop working?", "Can I ship a bicycle?"):
    print(question, "\n   ", answer(index, question))
print(count_answers(index, answer))
</script>
<script type="text/x-python" data-part="solution">
def answer(index, question):
    hit = retrieve(index, question)
    given = {page: index["texts"][page] for page in hit["pages"]}
    if not given:                                         # nothing found: do not pay for a model call
        return {"answer": REFUSAL, "pages": [], "mode": hit["mode"]}
    reply = model(question, given)
    text = None if reply is None else cite_or_reject(reply, given) or REFUSAL
    return {"answer": text, "pages": list(given), "mode": hit["mode"]}

for question in ("Until what time is chat open?", "What is the password of the secrets portal?",
                 "How fast does a blocked badge stop working?", "Can I ship a bicycle?"):
    print(question, "\n   ", answer(index, question))
print(count_answers(index, answer))
</script>
<script type="text/x-python" data-part="check">
_p = answer(index, "What is the password of the secrets portal?")["answer"]
assert _p is not None, "cite_or_reject returns None for an unsupported reply. The user must then read REFUSAL: ... or REFUSAL."
assert "brindle" not in _p.lower(), "The model made up a password, and you passed it on. Send the reply through cite_or_reject first."
assert _p == REFUSAL, f"The user should read {REFUSAL!r}. Yours: {_p!r}."
assert answer(index, "Until what time is chat open?")["answer"].endswith("[support-hours]"), "A supported answer carries its page. Return what cite_or_reject gives back, not the bare reply."
assert answer(index, "Xyzzy?") == {"answer": REFUSAL, "pages": [], "mode": "words only"}, "No page shares a word with 'Xyzzy?', so given is empty. Refuse before the model is called."
assert count_answers(index, answer) == {"answered right": 15, "answered wrong": 6, "refused rightly": 13, "refused wrongly": 2}, "The counts over the 36 questions differ from 15, 6, 13 and 2."
</script>
<div data-hint>An empty dictionary is false: <code>not given</code>.</div>
<div data-hint><code>cite_or_reject(reply, given) or REFUSAL</code></div>
</py-cell>

The bicycle question has two pages and no answer: no reply was recorded for them. The service says so and does not invent one. Version 2 uses the same rule.

| 36 questions | answered | refused |
|---|---|---|
| a page answers it (20) | 15 right, 3 wrong | 2 |
| no page answers it (16) | 3 made up | **13** |

Without the check, the user would have read an answer to all 16 unanswerable questions, a made-up password among them. The check stopped 13. Our patterns decide what counts as right. Nobody graded the replies one by one.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 310 176" role="img" aria-label="A citation says where to look. It does not say that the answer is true. 21 answers with a page, 15 right.">
  <text x="14" y="34" font-size="20">a citation says</text>
  <text x="14" y="62" font-size="20">where to look</text>
  <path class="ink hl" d="M12 71 Q70 77 130 70"/>
  <text x="14" y="108" font-size="20">it does not say: true</text>
  <text x="14" y="144" font-size="17" class="soft">21 answers with a page</text>
  <text x="14" y="166" font-size="17" class="soft">15 of them right</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: the embedding service is down.** Every call for a question's vector fails. The vectors of the pages are still in the index, but there is nothing to compare them with. Your `retrieve` falls back to words.

<predict-q id="b1-p" kind="choice">

Both halves found the right page for 27 of 30 questions. How many are left?

- 0. The service returns errors
- About 13, half of them
- <span data-correct>23</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · half a search" uses="handbook,handbook_vectors,bm25,fusion,cite_check,cited_runs,assistant_docs" needs="s2-retrieve,s3-gate">
<script type="text/x-python" data-part="starter">
index = ingest(DOCS)
both = found(index)

def vector_of(question):
    return None                                           # the embedding service does not answer

words = found(index)
print("both halves:", len(both), "  words only:", len(words))
for q in QUESTIONS:
    if q["id"] in both ^ words:
        print("  won " if q["id"] in words else "  lost", q["id"], q["text"])
print(retrieve(index, "How many days of holiday do I get?"))
</script>
</py-cell>

<div slot="why">

**23.** Five questions are lost and one is won. The lost ones use other words than the page: "holiday" for "annual leave", "forget everything we know" for "erase". The won one is the question about Friday evening, where the vectors had pulled the right page out of the best two.

So an outage of one half costs quality and not availability. That is a good trade, and a dangerous one. All requests succeed, and nothing looks broken. The word "words only" in each answer is the only sign. Count it, and let it ring when its share rises.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one page is missing.** The export skipped a single page, the one about a lost or stolen laptop. The new index has 24 pages of 25. One lost question is allowed, as in step 3.

<predict-q id="b2-p" kind="choice">

What does the gate say?

- <span data-correct>Yes, it may go live</span>
- No, the page count is too low
- No, too many questions are lost

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · 24 of 25" uses="handbook,handbook_vectors,bm25,fusion,cite_check,cited_runs,assistant_docs" needs="s2-retrieve,s3-gate">
<script type="text/x-python" data-part="starter">
index = ingest(DOCS)
without = lambda page: ingest([p for p in DOCS if p["id"] != page], index)
print("without lost-laptop:", may_go_live(without("lost-laptop"), index))
print(retrieve(without("lost-laptop"), "My computer was taken from my bag on the train"))

passes = [p["id"] for p in DOCS if may_go_live(without(p["id"]), index)[0]]
print(f"\nany single page: the gate lets {len(passes)} of 25 losses through")
print(", ".join(passes))
</script>
</py-cell>

<div slot="why">

**Yes.** 24 pages are more than 90%, and one lost question is allowed. For the person whose computer was stolen, the model now gets a page about freezing weather. The security team is on neither of the two pages.

The gate lets 11 of the 25 single losses through. Most pages have one question, so losing the page costs one question, and one is allowed. Two pages, the outdated versions, have no question at all.

An eval sees what its questions ask for. So do not leave this to the eval. A page that disappears without a deletion is a fact that code can check. You add it in exercise 2.

</div>
</break-it>

<figure class="hand-note">
<svg viewBox="0 0 470 150" role="img" aria-label="One page is lost, one question is lost, and one is allowed, so the gate says yes. Compare the page lists too.">
  <text x="14" y="34" font-size="19">1 page lost</text>
  <path class="ink" d="M118 28 L144 28 M136 22 L146 28 L136 34"/>
  <text x="156" y="34" font-size="19">1 question lost</text>
  <path class="ink" d="M288 28 L314 28 M306 22 L316 28 L306 34"/>
  <text x="326" y="34" font-size="19">"allowed"</text>
  <path class="ink no" d="M322 30 L410 24"/>
  <text x="14" y="84" font-size="19">so compare the page lists too</text>
  <path class="ink hl" d="M12 93 Q130 99 262 91"/>
  <text x="14" y="128" font-size="16" class="soft">11 of 25 single losses pass the 30 questions</text>
</svg>
</figure>

## In real models

Nothing here depends on the size of the model. The search, the gate and the check stay the same when you put a stronger one in the place of `model`. What changes is the number of replies that the check must stop.

**What a real version replaces:**

| Here | In your service |
|---|---|
| `DOCS`, 25 pages in a file | An export or an API of your wiki, page by page |
| `embed`, a recording | One call of an embedding model for each new text, in batches |
| a dictionary | A vector database, or PostgreSQL with an extension |
| `live = new` | An [[index alias|index-alias]] |
| `model`, a recording | One call with a deadline |
| `cite_or_reject`, words | The same, or a citation feature of your vendor |

The switch in one step is a feature of the products. Qdrant's documentation says that you can build a second collection "in the background" and then switch the alias to it: "Since all changes of aliases happen atomically, no concurrent requests will be affected during the switch." <claim-tag kind="documented"></claim-tag>

Dropbox described the search behind its assistant Dash in April 2025: a search by words, with chunking at question time and reranking by embeddings after it. For freshness it uses "both periodic data syncs and the implementation of webhooks whenever appropriate". <claim-tag kind="documented"></claim-tag> Their parts are arranged differently from ours. The seams are the same.

**What to do with this as an engineer**

1. Write 30 questions with their right page before you write the search.
2. Build a new index beside the live one. Never edit what is being read.
3. Put the mode of the search into each answer and each log line.
4. Let code add the citation. Refuse when it cannot.
5. Say in your portfolio what is wrong: 6 of 21. It is the most convincing line in it.

## Go deeper

### Exercise: take turns

With two pages in the prompt, joining by position misses three questions. In two of them, one half had the right page *first*, and the other pushed it out. Another way to join: the best page of each half, then the second of each, and so on. No page twice.

<py-cell id="d1-turns" title="Exercise 1 · a seat for each half" uses="handbook,handbook_vectors,bm25,fusion,cite_check,cited_runs,assistant_docs">
<script type="text/x-python" data-part="starter">
index = ingest(DOCS)

def take_turns(lists):
    """The first of each list, then the second of each list ... No page twice."""
    out = []
    for place in range(max(map(len, lists), default=0)):
        for ranking in lists:
            if place < len(ranking) and ____:
                out.append(ranking[place])
    return out

def turns(index, question, k=2):
    return {"pages": take_turns([by_words(index, question), by_meaning(index, vector_of(question))])[:k]}

print(take_turns([["a", "b"], ["a", "c", "d"]]))
for k in (1, 2, 3, 4):
    print(f"k={k}   joined by position {len(found(index, k=k))}   taking turns {len(found(index, turns, k))}   of 30")
print("lost:", found(index) - found(index, turns), " won:", found(index, turns) - found(index))
</script>
<script type="text/x-python" data-part="solution">
index = ingest(DOCS)

def take_turns(lists):
    """The first of each list, then the second of each list ... No page twice."""
    out = []
    for place in range(max(map(len, lists), default=0)):
        for ranking in lists:
            if place < len(ranking) and ranking[place] not in out:
                out.append(ranking[place])
    return out

def turns(index, question, k=2):
    return {"pages": take_turns([by_words(index, question), by_meaning(index, vector_of(question))])[:k]}

print(take_turns([["a", "b"], ["a", "c", "d"]]))
for k in (1, 2, 3, 4):
    print(f"k={k}   joined by position {len(found(index, k=k))}   taking turns {len(found(index, turns, k))}   of 30")
print("lost:", found(index) - found(index, turns), " won:", found(index, turns) - found(index))
</script>
<script type="text/x-python" data-part="check">
assert take_turns([["a", "b"], ["a", "c", "d"]]) == ["a", "b", "c", "d"], f"Expected a, b, c, d. Yours: {take_turns([['a', 'b'], ['a', 'c', 'd']])}. A page that is in the result already is skipped."
assert take_turns([[], ["x"]]) == ["x"] and take_turns([]) == [], "An empty list must not stop the others."
assert len(found(index, turns, 2)) == 28, f"Taking turns finds 28 of 30 with k=2. Yours: {len(found(index, turns, 2))}."
</script>
<div data-hint>What must be true of the page before you append it?</div>
<div data-hint><code>ranking[place] not in out</code></div>
</py-cell>

28 against 27. Two won, one lost. Do not switch for that. The difference is one question of 30, and we chose the idea after looking at the three failures of this very set. Write new questions first, then compare. [Sample size](#/l/11-evals/sample-size-and-confidence) shows how many you would need.

The other way out is a larger k:

| Pages in the prompt | found, of 30 | tokens of pages, about |
|---|---|---|
| 1 | 21 | 60 |
| 2 | 27 | 120 |
| 3 | 29 | 181 |
| 4 | 30 | 241 |

Tokens are estimated as characters divided by 4. Four pages find all 30 here, for 121 tokens more. We keep k = 2, because the replies were recorded with two pages, and versions 2 to 4 use the same replies. In your own service, 4 is the better start. Then record again, since more pages also change what the model writes.

### Exercise: no page leaves without a reason

Experiment 2 showed what the eval cannot see. Add a rule in code. Pages may leave the index only when their deletion was reported.

<py-cell id="d2-gone" title="Exercise 2 · a guard for lost pages" uses="handbook,handbook_vectors,bm25,fusion,cite_check,cited_runs,assistant_docs">
<script type="text/x-python" data-part="starter">
index = ingest(DOCS)

def gone(new, live, deleted=()):
    """The pages that left although nobody reported their deletion."""
    return sorted(____)

def strict_gate(new, live, deleted=()):
    missing = gone(new, live, deleted)
    if missing:
        return False, "pages without a deletion: " + ", ".join(missing)
    return may_go_live(new, live)

def let_through(gate):
    return sum(gate(ingest([p for p in DOCS if p["id"] != page["id"]], index), index)[0] for page in DOCS)

print("single losses let through:", let_through(may_go_live), "before,", let_through(strict_gate), "now")
archive = ingest([p for p in DOCS if p["id"] != "on-call-2025"], index)
print("a real deletion:", strict_gate(archive, index, deleted=["on-call-2025"]))
print("pages no question asks for:", unasked(index))
</script>
<script type="text/x-python" data-part="solution">
index = ingest(DOCS)

def gone(new, live, deleted=()):
    """The pages that left although nobody reported their deletion."""
    return sorted(set(live["texts"]) - set(new["texts"]) - set(deleted))

def strict_gate(new, live, deleted=()):
    missing = gone(new, live, deleted)
    if missing:
        return False, "pages without a deletion: " + ", ".join(missing)
    return may_go_live(new, live)

def let_through(gate):
    return sum(gate(ingest([p for p in DOCS if p["id"] != page["id"]], index), index)[0] for page in DOCS)

print("single losses let through:", let_through(may_go_live), "before,", let_through(strict_gate), "now")
archive = ingest([p for p in DOCS if p["id"] != "on-call-2025"], index)
print("a real deletion:", strict_gate(archive, index, deleted=["on-call-2025"]))
print("pages no question asks for:", unasked(index))
</script>
<script type="text/x-python" data-part="check">
_i = lambda *pages: {"texts": {p: p for p in pages}}
assert gone(_i("a", "b", "new"), _i("a", "b")) == [], "A new page is not a lost one. Start from the pages of the LIVE index and take away those of the new one."
assert gone(_i("a"), _i("a", "b", "c"), ["b"]) == ["c"], f"b was deleted on purpose, c was not. Expected ['c']. Yours: {gone(_i('a'), _i('a', 'b', 'c'), ['b'])}."
assert let_through(strict_gate) == 0, f"No unexplained loss may pass. Yours lets {let_through(strict_gate)} through."
</script>
<div data-hint>Three sets: live, new, deleted. Subtract twice.</div>
<div data-hint><code>set(live["texts"]) - set(new["texts"]) - set(deleted)</code></div>
</py-cell>

From 11 to 0. The rule costs one set difference. It needs a source that *reports* deletions, or a person who confirms the list. Both are better than guessing.

### Why the refusal comes after the model

A refusal before the call would save its price. Could the joined score decide? Compute the best score for the questions that no page answers. "What is the wifi password in the office?" gets 2/61 = 0.0328. That is the highest score possible: `lost-laptop` is first in both lists.

Joining by position throws the strength of a match away. It knows who is first, and not whether the first is any good. For 14 of our 30 answerable questions, the best page scores *less* than that. So a limit on the joined score is of no use here. A limit on the BM25 score can work, and [Saying "I don't know"](#/l/9-rag/saying-i-dont-know) builds one. Version 1 has only the simplest form: no page at all, no call.

### Why the prompt does not say "or say you don't know"

The recorded prompt has no such rule. The same model was also recorded with one: "If the documents do not contain the answer, reply exactly: Not in the documents." Then it refuses many questions that it could answer. Version 3 [compares both](#/l/11-evals/project-assistant-eval-suite) over all 36. A stronger model may follow the rule better. Measure it with yours, and keep the check in either case, because a prompt is a request and the check is code.

### The door

The service needs a key from its caller and does not start without one. This cell calls the web application as a server would, without a network.

<py-cell id="d3-web" title="Version 1 through a web door" uses="handbook,handbook_vectors,bm25,fusion,cite_check,cited_runs,assistant_docs">
<script type="text/x-python" data-part="starter">
import io, json

def call(app, method, path, body=None, key=""):
    raw, status = json.dumps(body).encode(), []
    out = web(app)({"REQUEST_METHOD": method, "PATH_INFO": path, "HTTP_X_ASSISTANT_KEY": key,
                    "CONTENT_LENGTH": str(len(raw)), "wsgi.input": io.BytesIO(raw)}, lambda s, headers: status.append(s))
    return status[0], json.loads(out[0])

for env in ({}, {"ASSISTANT_KEY": ""}):
    try:
        start(env)
    except SystemExit as stop:
        print(env, "->", stop)

app = start({"ASSISTANT_KEY": EXAMPLE_KEY})
question = {"question": "May I read a pickup code to a customer on the phone?"}
print(call(app, "GET", "/live"))
print(call(app, "POST", "/v1/answer", question))
print(call(app, "POST", "/v1/answer", question, key=EXAMPLE_KEY))
print(call(app, "POST", "/v1/answer", {"question": ""}, key=EXAMPLE_KEY))
</script>
</py-cell>

A request for an answer that sends no key, an empty one or a wrong one gets status 401 and no answer.

An empty key on the service's side is worse than none at all: a stranger who sends no key sends an empty text, and the two are equal. So the start refuses it.

`python project-document-assistant.py serve` starts the same application on your own machine, with the small server in Python's standard library. **We have not run that command**, only the application behind it. It can play 36 answers. For all other questions it returns the two pages and `null` as the answer.

### What to show in a portfolio

A reviewer has five minutes. Give them this:

1. **One picture**: the two paths from the top of this page.
2. **One command** that runs all checks without a key.
3. **One table**: found 27 of 30, answered 21 of 36, 15 of them right.
4. **Three failures**, printed in full, with the cause.
5. **What is not there**: users, permissions per person, a real embedding call.

Then show the gate stopping `HALF`. A demo that answers a question proves little. A demo that refuses a broken index is rare.

### Common mistakes, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Good answers in the test, refusals live | The live index lacks pages | Count the pages of both, compare the ids |
| Found by words, never by meaning | New pages got no vector | Pages in `texts` without an entry in `rows` |
| Quality drops for an hour, no errors | The embedding service timed out | The share of "words only" in the log |
| The embedding bill comes again each night | The fingerprint covers a changing field, such as the export date | Ingest twice. The second run must make 0 calls |
| A citation opens an old text | The page changed after the answer | Store the page's fingerprint with the answer |
| All citations are fine, users complain | The check compares words, not facts | Read 20 answers beside their pages |

### Trade-offs

- **Whole pages or chunks.** Our pages have about 60 tokens, so a page is a chunk. Longer ones need [chunking](#/l/9-rag/chunking), and then the citation should name the page *and* the section.
- **Build new or patch.** A new index each time is simple and safe, and holds everything twice for a moment. At some size you must patch, and then you need an audit of what is really there.
- **Fall back or fail.** For a help desk, words only is better than nothing. For a search over contracts, a silently worse search may be the greater harm. Then show it to the user.
- **Refuse more or answer more.** The check refused two questions that a page answers. In one, the reply was right: "35 days". Its words differed too much from the page.

### Harder exercises

1. Store the fingerprint of each cited page in the answer. Write `is_outdated(answer, index)`.
2. Both refund pages are in the prompt for "How large a refund can a support agent approve?". Which date rule would you add, and where: in ingestion, in the search or in the prompt? [Stale documents](#/l/9-rag/stale-documents) has the options.
3. Change `full_text` so that it leaves out the title. Predict first what happens to the vectors on this page, and why.
4. Give `retrieve` a deadline for the vector: after 300 ms, words only. What do you log?

### Interview questions

**"Walk me through your RAG project."**
Two paths. Pages go into a new index with a word half and a vector half, 30 labelled questions decide whether it goes live, and it is switched in one step. A question goes through both halves, two pages go to the model, and code checks each sentence against them. Then I name the numbers, and that 6 of 21 answers were wrong.

**"The embedding provider is down. What does your user see?"**
An answer, from the word search. In my labelled set, the right page is found for 23 questions in place of 27. The answer and the log say "words only", and an alarm watches that share.

**"How do you know that a new index is not worse?"**
I compare which questions it finds with those that the live one finds, by id and not by the total. I also compare the page lists, because losing one page can cost only one question, and that looks like noise.

**"Why not trust the model to cite?"**
A model can write an id that was never there. Code picks the page here, so the id always exists. Whether the page supports the sentence is a second question, and comparing words answers it only roughly.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why does an index with two halves go live as one object?

<div slot="answer">

Updated apart, the halves disagree for a while. A deleted page still comes back from one of them, or a new page is found by words only. One object, switched in one step, has no such state.

</div>
</recall-q>
<recall-q id="r2">

The embedding service is down, and all requests succeed. What did you lose, and how do you notice?

<div slot="answer">

Questions that use other words than the page: 23 found here in place of 27. You notice only if each answer carries its mode, and somebody counts "words only".

</div>
</recall-q>
<recall-q id="r3">

A new index lost one page of 25, and the retrieval eval let it pass. Why, and what do you add?

<div slot="answer">

Most pages have a single labelled question, and one lost question was allowed. Compare the lists of page ids in code: a page may leave only when its deletion was reported.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="qdrant-collection-aliases,cormack-rrf-2009,dropbox-dash-rag-2025"></res-list>
