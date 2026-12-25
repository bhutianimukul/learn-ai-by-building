---
id: 9-rag/rag-from-scratch
title: RAG from scratch
build: Load, chunk, embed, retrieve, build the prompt and answer, in about 40 lines. Then find out which part failed on each of 30 questions.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["embedding", "system-prompt"]
widget: rag-from-scratch
sources:
  - Lewis et al., Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks | https://arxiv.org/abs/2005.11401 | 2020-05-22
  - Anthropic, Reduce hallucinations | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations | opened 2026-12-26
  - Anthropic, Introducing Contextual Retrieval | https://www.anthropic.com/engineering/contextual-retrieval | 2024-09-19
  - SmolLM2-1.7B-Instruct, model card | https://huggingface.co/HuggingFaceTB/SmolLM2-1.7B-Instruct | opened 2026-12-26
---

You can search a handbook, by words and by meaning, and you can cut long documents. Now a model joins. **[[RAG|rag]]**, retrieval-augmented generation, is one sentence of design: search first, put what you found in the prompt, and ask the model to answer from it. The code is short, and most of this lesson is about the harder half: seeing which part failed when an answer is wrong.

### What runs on this page

- **The documents** are the 25 of the invented Brindle Lockers handbook, with 30 labelled questions and 4 that no document answers.
- **The search runs here.** It uses recorded [[embeddings|embedding]] of all-MiniLM-L6-v2, as in [semantic search](#/l/9-rag/semantic-search).
- **The replies are a recording.** SmolLM2-1.7B-Instruct, a small open model, answered 83 prompts once, on a rented server (AMD EPYC 9V45, 25 December 2026). It always took the most likely next token, up to 80. A larger model would do better on some of these questions. We did not test one.
- **How replies are marked** was written down before the model ran: each question has a fact that a right reply must contain, such as "72 hours".

## Predict

<predict-q id="p-right" kind="choice">

For 27 of the 30 questions, the search puts the document with the answer into the prompt. In how many of those 27 does this small model give the right answer?

- About 25
- About 20
- <span data-correct>About 12</span>

<div slot="reveal">

**12.** In 11 of the other 15 it replied "Not in the documents", with the right document in front of it.

If you measured only the search, you would report 27 of 30 and be proud. If you looked only at the answers, you might spend a month on a better search, and gain 3 questions at most. You need both numbers.

</div>
</predict-q>

## Play

Choose a question and what the model gets to read. Three things to try:

1. Start with the pickup code. Then press **No documents**. The answer still sounds sure. Is it right?
2. Choose "How large a refund can a support agent approve?". Read the exact prompt: which document is newer, and which one did the model use?
3. Choose "How much does a locker cost to buy?". Where does the price come from?

<rag-lab id="rl" question="q04"></rag-lab>

The player walks through the same run, and asks you which part failed.

<flow-player flow="rag-run" input-from="#rl" title="One question through the pipeline"></flow-player>

## The idea

A model knows what was in its training text. It has never seen your handbook, and nothing in its reply tells you so. RAG changes the task from *remember* to *read*.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Once: documents, chunks, rows of numbers. For each question: search, prompt with chunks and question, model, answer.">
  <text x="12" y="28" font-size="17" class="soft">once, and again when a document changes</text>
  <text x="12" y="58" font-size="19">documents</text>
  <path class="ink" d="M104 52 L132 52 M123 45 L134 52 L123 59"/>
  <text x="144" y="58" font-size="19">chunks</text>
  <path class="ink" d="M206 52 L234 52 M225 45 L236 52 L225 59"/>
  <text x="246" y="58" font-size="19">rows of numbers</text>
  <text x="12" y="106" font-size="17" class="soft">for every question</text>
  <text x="12" y="138" font-size="19">search</text>
  <path class="ink" d="M74 132 L102 132 M93 125 L104 132 L93 139"/>
  <text x="114" y="138" font-size="19">prompt</text>
  <path class="ink" d="M178 132 L206 132 M197 125 L208 132 L197 139"/>
  <text x="218" y="138" font-size="19">model</text>
  <path class="ink" d="M274 132 L302 132 M293 125 L304 132 L293 139"/>
  <text x="314" y="138" font-size="19">answer</text>
  <path class="ink hl" d="M112 147 Q146 153 176 146"/>
  <text x="96" y="174" font-size="16" class="soft">all the model will ever see</text>
</svg>
</figure>

You know this shape. It is a function call: the search fills in the arguments, and the model is the function body. What is not in the arguments is not known inside. The comparison stops at the end: a function that lacks an argument raises an error, and a model writes something anyway.

The prompt has three parts:

<catch-up id="system-prompt">

In this lesson: the rules and the documents go into the system prompt, and the question is the user message.

</catch-up>

1. **Rules.** Use only the documents. If the answer is not there, say so, in fixed words that your code can recognise.
2. **The chunks**, each with its source and its date.
3. **The question**, as the user typed it.

<predict-q id="p-date" kind="choice">

The handbook holds an old refund policy and a new one. Both are found. The text of neither says which is current. What must the prompt contain so that a reader could choose?

- Nothing more, the model will notice
- The similarity score of each document
- <span data-correct>The date of each document, and a rule about which one wins</span>

<div slot="reveal">

The two texts differ only in their numbers, so nothing in them can settle it. The scores are nearly equal. The date is known to your database, and it reaches the model only if you print it into the prompt. As you may have seen in Play, that makes the right choice *possible*, and not certain.

</div>
</predict-q>

## Code along

Four steps. Each one is a stage of the pipeline.

### Step 1: load and chunk

A chunk needs more than text. Keep its source, so that the answer can name it, and its date. We use the recursive chunker from [the last lesson](#/l/9-rag/chunking), at most 60 words. And we put the title in front of each chunk, so that it can be understood alone.

<py-cell id="s1-load" title="Step 1 · one record per chunk" uses="handbook,handbook_long">
<script type="text/x-python" data-part="starter">
def load_chunks(docs):
    records = []
    for doc in docs:
        for n, text in enumerate(recursive(____, 60)):       # cut the document's text
            records.append({
                "id": f"{doc['id']}#{n}",                    # document and position
                "source": doc["id"],
                "updated": ____,                             # the document's date
                "text": f"{doc['title']}. {text}",
            })
    return records

records = load_chunks(DOCS)
print(len(DOCS), "documents,", len(records), "chunks")
print(records[0])
</script>
<script type="text/x-python" data-part="solution">
def load_chunks(docs):
    records = []
    for doc in docs:
        for n, text in enumerate(recursive(doc["text"], 60)):       # cut the document's text
            records.append({
                "id": f"{doc['id']}#{n}",                    # document and position
                "source": doc["id"],
                "updated": doc["updated"],                   # the document's date
                "text": f"{doc['title']}. {text}",
            })
    return records

records = load_chunks(DOCS)
print(len(DOCS), "documents,", len(records), "chunks")
print(records[0])
</script>
<script type="text/x-python" data-part="check">
_r = load_chunks([{"id": "x", "title": "Long", "updated": "2026-01-01", "text": "one two three four five six. " * 15}])
assert len(_r) == 2, f"A document of 90 words should give 2 chunks. Yours gave {len(_r)}. Cut doc['text'], with at most 60 words."
assert [c["id"] for c in _r] == ["x#0", "x#1"], f"The ids should be x#0 and x#1. Yours: {[c['id'] for c in _r]}."
assert all(c["updated"] == "2026-01-01" for c in _r), f"Every chunk should carry the date of its document. Yours: {_r[0]['updated']!r}."
assert load_chunks(DOCS)[0]["text"] == TEXTS["refund-policy"], "The text of the first chunk should be its title, a full stop, and the policy, once."
</script>
<div data-hint>A document is a dictionary with <code>id</code>, <code>title</code>, <code>team</code>, <code>updated</code> and <code>text</code>.</div>
<div data-hint><code>doc["text"]</code> and <code>doc["updated"]</code></div>
</py-cell>

25 documents give 25 chunks, because each is shorter than 60 words. With real documents this line does more.

### Step 2: embed once, retrieve for each question

The search from two lessons ago is supplied: `embed_documents(texts, embed)` makes the matrix, and `semantic_search` returns the best chunk ids with their scores.

<py-cell id="s2-retrieve" title="Step 2 · the best 3 chunks" uses="handbook,handbook_long,handbook_vectors,semantic" needs="s1-load" packages="numpy">
<script type="text/x-python" data-part="starter">
CHUNKS = {c["id"]: c for c in load_chunks(DOCS)}
ids, D = embed_documents({i: ____ for i, c in CHUNKS.items()}, embed)      # once: chunk id -> text

def retrieve(question, k=3):
    best = semantic_search(question, ids, D, embed, k)      # [(chunk id, score), ...]
    return [____ for i, score in best]                      # the whole records, not only their ids

for c in retrieve("How long does a pickup code work?"):
    print(c["id"], "|", c["updated"], "|", c["text"][:60])
</script>
<script type="text/x-python" data-part="solution">
CHUNKS = {c["id"]: c for c in load_chunks(DOCS)}
ids, D = embed_documents({i: c["text"] for i, c in CHUNKS.items()}, embed)      # once: chunk id -> text

def retrieve(question, k=3):
    best = semantic_search(question, ids, D, embed, k)      # [(chunk id, score), ...]
    return [CHUNKS[i] for i, score in best]                 # the whole records, not only their ids

for c in retrieve("How long does a pickup code work?"):
    print(c["id"], "|", c["updated"], "|", c["text"][:60])
</script>
<script type="text/x-python" data-part="check">
_f = retrieve("How long does a pickup code work?")
assert len(_f) == 3, f"k is 3, so three chunks should come back. Yours: {len(_f)}."
assert isinstance(_f[0], dict), f"retrieve should return whole records, with source and date. Yours returned {type(_f[0]).__name__}. Look the id up in CHUNKS."
assert [c["source"] for c in _f] == ["code-expired", "code-not-received", "change-locker"], f"Expected code-expired first. Yours: {[c['source'] for c in _f]}."
assert len(retrieve("The doors are frozen shut", k=5)) == 5, "k should be passed on to the search."
</script>
<div data-hint>A <code>KeyError</code> about a missing embedding means that something other than the chunk's text was embedded.</div>
<div data-hint><code>c["text"]</code> and <code>CHUNKS[i]</code></div>
</py-cell>

### Step 3: the prompt

This is the only place where search and model meet, and it is string formatting. The format is part of the program: the recording below knows the exact prompt, down to each line break.

<py-cell id="s3-prompt" title="Step 3 · rules, documents, question" uses="rag">
<script type="text/x-python" data-part="starter">
# RULES is supplied. Print it once and read it: every sentence is there for a reason.
def build_prompt(question, chunks, rules=RULES):
    blocks = []
    for number, c in enumerate(chunks, 1):
        head = f"[Document {number}: {c['source']}, updated {____}]"
        blocks.append(head + "\n" + ____)                       # the chunk's text under its head
    system = rules + "\n\n" + "\n\n".join(blocks)
    return [{"role": "system", "content": system},
            {"role": "user", "content": ____}]

example = [{"source": "parcel-size", "updated": "2025-03-14", "text": "Largest parcel. Up to 20 kilograms."}]
for message in build_prompt("How heavy can a parcel be?", example):
    print(message["role"].upper(), "\n" + message["content"], "\n")
</script>
<script type="text/x-python" data-part="solution">
# RULES is supplied. Print it once and read it: every sentence is there for a reason.
def build_prompt(question, chunks, rules=RULES):
    blocks = []
    for number, c in enumerate(chunks, 1):
        head = f"[Document {number}: {c['source']}, updated {c['updated']}]"
        blocks.append(head + "\n" + c["text"])                  # the chunk's text under its head
    system = rules + "\n\n" + "\n\n".join(blocks)
    return [{"role": "system", "content": system},
            {"role": "user", "content": question}]

example = [{"source": "parcel-size", "updated": "2025-03-14", "text": "Largest parcel. Up to 20 kilograms."}]
for message in build_prompt("How heavy can a parcel be?", example):
    print(message["role"].upper(), "\n" + message["content"], "\n")
</script>
<script type="text/x-python" data-part="check">
_c = [{"source": "a", "updated": "2026-01-02", "text": "Alpha."}, {"source": "b", "updated": "2025-01-02", "text": "Beta."}]
_m = build_prompt("Why?", _c, rules="R")
assert _m[1] == {"role": "user", "content": "Why?"}, f"The user message should be the question and nothing else. Yours: {_m[1]}."
_want = "R\n\n[Document 1: a, updated 2026-01-02]\nAlpha.\n\n[Document 2: b, updated 2025-01-02]\nBeta."
assert "2026-01-02" in _m[0]["content"], "The date of each chunk belongs in its head: c['updated']. Without it nobody can tell the old version from the new one."
assert _m[0]["content"] == _want, f"The system message should be {_want!r}. Yours: {_m[0]['content']!r}."
</script>
<div data-hint>Each chunk is a record from step 1, with the keys <code>source</code>, <code>updated</code> and <code>text</code>.</div>
<div data-hint><code>c['updated']</code>, <code>c["text"]</code> and <code>question</code></div>
</py-cell>

### Step 4: answer, and count twice

`ask_model(messages)` stands where a call to a model would be. It returns the recorded reply to exactly this prompt. `mark(reply, fact, old_fact)` gives one of four marks: *right*; *old*, when the fact is from the outdated version; *not found*, when the model says it does not know; and *other*.

<py-cell id="s4-answer" title="Step 4 · the whole pipeline, 30 questions" uses="handbook,handbook_long,handbook_vectors,semantic,rag,rag_runs" needs="s1-load,s2-retrieve,s3-prompt" packages="numpy">
<script type="text/x-python" data-part="starter">
from collections import Counter

def answer(question):
    chunks = ____                                   # search
    reply = ask_model(____)                         # then ask, with what was found
    return {"text": reply, "sources": [c["source"] for c in chunks]}

print(answer("How long does a pickup code work?"), "\n")

found, missed = Counter(), Counter()
for q in QUESTIONS:
    a = answer(q["text"])
    label = mark(a["text"], FACTS[q["id"]], OLD_FACTS.get(q["id"]))
    in_prompt = any(source in q["answers"] for source in a["sources"])
    (found if in_prompt else missed)[label] += 1

print("right document in the prompt:", sum(found.values()), dict(found))
print("search missed it:            ", sum(missed.values()), dict(missed))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def answer(question):
    chunks = retrieve(question)                     # search
    reply = ask_model(build_prompt(question, chunks))      # then ask, with what was found
    return {"text": reply, "sources": [c["source"] for c in chunks]}

print(answer("How long does a pickup code work?"), "\n")

found, missed = Counter(), Counter()
for q in QUESTIONS:
    a = answer(q["text"])
    label = mark(a["text"], FACTS[q["id"]], OLD_FACTS.get(q["id"]))
    in_prompt = any(source in q["answers"] for source in a["sources"])
    (found if in_prompt else missed)[label] += 1

print("right document in the prompt:", sum(found.values()), dict(found))
print("search missed it:            ", sum(missed.values()), dict(missed))
</script>
<script type="text/x-python" data-part="check">
_a = answer("When is phone support open?")
assert _a["text"] == recorded("rag/q10"), f"Expected the recorded reply about phone support. Yours: {_a['text']!r}."
assert _a["sources"][0] == "support-hours" and len(_a["sources"]) == 3, f"The sources should be the three documents that were in the prompt, best first. Yours: {_a['sources']}."
assert found["right"] == 12 and found["not found"] == 11 and sum(missed.values()) == 3, f"Expected 12 right and 11 'not found' among the 27 found, and 3 missed. Yours: {dict(found)} and {dict(missed)}."
</script>
<div data-hint>You wrote both functions: <code>retrieve</code> in step 2, <code>build_prompt</code> in step 3.</div>
<div data-hint><code>retrieve(question)</code>, then <code>build_prompt(question, chunks)</code>. "This exact prompt was not recorded" means that question or chunks are not the ones from this call.</div>
</py-cell>

That is RAG: four short functions. For the pickup code, the reply is "A pickup code works for 72 hours after delivery.", marked *right*. Now read the counts.

| Of 30 questions | right | "not in the documents" | old version | other |
|---|---|---|---|---|
| right document in the prompt (27) | 12 | 11 | 2 | 2 |
| search missed it (3) | 0 | 1 | 0 | 2 |

The search lost 3 questions and the model lost 15. Two of the search's misses are the dangerous kind. "Is it safe to release on Friday evening?" got three documents about opening hours and restarts, and the reply "Yes, it is safe to release on Friday evening." The handbook says the opposite.

## Break it

<break-it id="b1">

**Experiment 1: take one rule away.** The rules say: "If the documents do not contain the answer, reply exactly: Not in the documents." With it, the model refused 3 of the 4 questions that nothing answers. Now the sentence is deleted, and all else stays.

<predict-q id="b1-p" kind="number" answer="1" accept="1|one">

How many of the 4 does it refuse now?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · without the way out" uses="handbook,handbook_long,handbook_vectors,semantic,rag,rag_runs" needs="s1-load,s2-retrieve,s3-prompt" packages="numpy">
<script type="text/x-python" data-part="starter">
for q in NO_ANSWER:
    chunks = retrieve(q["text"])
    print(q["text"])
    print("   with the rule:   ", ask_model(build_prompt(q["text"], chunks)))
    print("   without the rule:", ask_model(build_prompt(q["text"], chunks, rules=NO_RULE)))
</script>
</py-cell>

<div slot="why">

**One.** The office now has a wifi password, and the company has lockers in Portugal. Both are invented. The search always returns three documents, and a model asked for an answer writes one. The rule gives it something else to write.

Two limits. The rule did not help with the price: "100 euros" appears both times, and in no document. And a way out can be taken too often: the same sentence came back for 11 questions that the documents *do* answer. We did not record those 11 without the rule, so we cannot say how many it caused.

Four questions are enough to show the effect and far too few to measure it. [Saying "I don't know"](#/l/9-rag/saying-i-dont-know) measures both sides.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the search returns the wrong document.** For 12 questions with one short, checkable fact, we take away the right document and hand over the nearest one that does *not* hold the answer. Next to it: the same 12 questions with no documents at all, and with a prompt that does not mention any.

<predict-q id="b2-p" kind="choice">

What does the model mostly do with a wrong document?

- It answers from the wrong document
- <span data-correct>It mostly says "Not in the documents", but not always</span>
- It answers from memory, and is mostly right

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · wrong document, no document" uses="handbook,handbook_long,handbook_vectors,semantic,rag,rag_runs" needs="s1-load,s2-retrieve,s3-prompt" packages="numpy">
<script type="text/x-python" data-part="starter">
from collections import Counter
TWELVE = ["q04", "q06", "q09", "q10", "q11", "q12", "q15", "q18", "q23", "q25", "q27", "q28"]

def nearest_wrong(q):
    not_these = set(q["answers"]) | {old for old, new in OLD.items() if new in q["answers"]}
    return next(c for c in retrieve(q["text"], k=25) if c["source"] not in not_these)

count = {"best 3 documents": Counter(), "wrong document": Counter(), "no document": Counter()}
for q in QUESTIONS:
    if q["id"] in TWELVE:
        alone = [{"role": "system", "content": ALONE}, {"role": "user", "content": q["text"]}]
        prompts = {"best 3 documents": build_prompt(q["text"], retrieve(q["text"])),
                   "wrong document": build_prompt(q["text"], [nearest_wrong(q)]), "no document": alone}
        print(q["text"])
        for way, messages in prompts.items():
            reply = ask_model(messages)
            count[way][mark(reply, FACTS[q["id"]], OLD_FACTS.get(q["id"]))] += 1
            print(f"   {way:16} {reply[:90]}")
for way, marks in count.items():
    print(way, dict(marks))
</script>
</py-cell>

<div slot="why">

| 12 questions | right | "not in the documents" | old | other |
|---|---|---|---|---|
| the best 3 documents | 7 | 3 | 1 | 1 |
| one wrong document | 0 | 8 | 0 | 4 |
| no document | 3 | 1 | 0 | 8 |

With a wrong document it refused 8 times and made something up 4 times. For the pickup code, the wrong document was "Customer has no pickup code", and the reply was "Not in the documents". The article on expired codes led to "You must acknowledge a page within 24 hours": a number from the wrong text, in a confident sentence about another subject.

Without documents it invented freely: pickup codes last "30 minutes", parcels may weigh "2,000 pounds". The 3 right ones are lucky. One says that the backup runs at 2:00 AM, which is true, *and 8:00 PM*, which is not. The two prompts differ in their rules as well as in the documents, so the rule may explain part of the gap.

An answer that sounds good tells you nothing about which row of this table you are in. The list of sources does. That is why `answer` returns it.

</div>
</break-it>

## In real models

What we expect to last:

- **The model sees the prompt and nothing else.** Every date, title or permission that matters has to be printed into it or enforced before it.
- **Search and answer fail separately, so measure them separately.** "Was the right chunk in the prompt?" and "was the reply right, given that it was?"
- **There is always a nearest chunk.** Something must be allowed to say "not here".
- **Return the sources with the answer.** They cost nothing, and they are the first thing you look at when an answer is wrong.

<right-now checked="2026-12-26">

**What some current documentation says.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

- **Anthropic's guide on hallucinations** recommends to give the model permission to say "I don't know", and says this "can drastically reduce false information". It also advises to tell it to use only the documents provided, and to have it quote them. Its own note: these techniques "don't eliminate them entirely".
- **Anthropic on small collections** (September 2024): below about 200,000 tokens, around 500 pages, you can put the whole collection into the prompt and skip the search.
- **SmolLM2-1.7B-Instruct**, the model of our recording, has 1.7 billion parameters and the Apache 2.0 licence. Its card says that its text "may not always be factually accurate".

Sources: [Anthropic: reduce hallucinations](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations) · [Anthropic: contextual retrieval](https://www.anthropic.com/engineering/contextual-retrieval) · [model card](https://huggingface.co/HuggingFaceTB/SmolLM2-1.7B-Instruct)

</right-now>

Take the second point seriously. Our whole handbook has about 1,100 words. In a real project of this size you would send all of it with each question and build no search. We use it because it is small enough to check every answer by hand.

**What to do with this as an engineer**

1. Build the plain version first: this one, with a real model, on your real documents.
2. Collect 30 real questions with the right source and the right fact, and some that have no answer.
3. Report two numbers: right source in the prompt, and right answer when it was.
4. Log the chunk ids and the exact prompt with every answer. Without them you cannot debug.
5. Repair the part that loses more questions. Then measure again.

## Go deeper

### Which part failed?

You counted the two failures apart in step 4. Make it a function, so that every future change to the pipeline can be judged by it. There is a rule for the order: look at the search first. If the right document was not in the prompt, the model cannot be blamed.

<py-cell id="d1-stage" title="Exercise · name the part that failed" uses="handbook,rag,rag_runs,handbook_long,handbook_vectors,semantic" needs="s1-load,s2-retrieve,s3-prompt" packages="numpy">
<script type="text/x-python" data-part="starter">
from collections import Counter

def failed_part(answers, sources, label):
    """answers: ids of the documents that answer (may be empty). sources: ids in the prompt. label: from mark()."""
    if not answers:                                          # nothing answers this question
        return "none" if label == ____ else "model"
    if not any(____ for source in sources):                  # the right document never reached the model
        return "search"
    return "none" if label == "right" else "model"

count = Counter()
for q in QUESTIONS + NO_ANSWER:
    chunks = retrieve(q["text"])
    label = mark(ask_model(build_prompt(q["text"], chunks)), FACTS.get(q["id"]), OLD_FACTS.get(q["id"]))
    count[failed_part(q.get("answers", []), [c["source"] for c in chunks], label)] += 1
print(dict(count))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def failed_part(answers, sources, label):
    """answers: ids of the documents that answer (may be empty). sources: ids in the prompt. label: from mark()."""
    if not answers:                                          # nothing answers this question
        return "none" if label == "not found" else "model"
    if not any(source in answers for source in sources):     # the right document never reached the model
        return "search"
    return "none" if label == "right" else "model"

count = Counter()
for q in QUESTIONS + NO_ANSWER:
    chunks = retrieve(q["text"])
    label = mark(ask_model(build_prompt(q["text"], chunks)), FACTS.get(q["id"]), OLD_FACTS.get(q["id"]))
    count[failed_part(q.get("answers", []), [c["source"] for c in chunks], label)] += 1
print(dict(count))
</script>
<script type="text/x-python" data-part="check">
assert failed_part([], ["a"], "not found") == "none", "No document answers, and the model said so. That is a success: compare the label with 'not found'."
assert failed_part([], ["a"], "other") == "model", "No document answers, and the model answered anyway. That is the model's failure."
assert failed_part(["a"], ["b", "c"], "not found") == "search", "The answer is in document a, and a was not in the prompt: the search failed, whatever the model said."
assert failed_part(["a"], ["b", "c"], "right") == "search", "A right reply without the right document is luck. The search still failed."
assert failed_part(["a"], ["b", "a"], "right") == "none", "The right document was second in the prompt and the reply is right. Nothing failed."
assert failed_part(["a"], ["a"], "old") == "model", "The right document was there and the reply used the old version: the model failed."
</script>
<div data-hint>When nothing answers the question, the wanted label is <code>"not found"</code>.</div>
<div data-hint><code>source in answers</code>, for any of the sources.</div>
</py-cell>

Over all 34 questions: nothing failed in 15, the search in 3, the model in 16. For this pipeline, work on the search is nearly wasted. Work on the model or the prompt is where the gain is. With a strong model the picture may be the reverse. The function stays the same.

Note the fourth check. A right reply without the right document counts as a failure of the search. You got lucky once. You cannot ship luck.

### Do not trust the marks either

The marks come from patterns. A pattern asks "does the reply contain *new key*, or *console*?" and not "is the reply true?" Read what it marked as right.

<py-cell id="d2-read" title="Try it · read what was marked right" uses="handbook,rag,rag_runs">
<script type="text/x-python" data-part="starter">
for q in QUESTIONS:
    reply = recorded("rag/" + q["id"])
    if mark(reply, FACTS[q["id"]], OLD_FACTS.get(q["id"])) == "right":
        print("Q:", q["text"])
        print("A:", reply)
        print("   the handbook:", " / ".join(BY_ID[a]["text"] for a in q["answers"])[:170], "\n")
</script>
</py-cell>

One of the 12 is false. To rotate an API key, the reply invents a Settings section and a button, and sends the new key by email. The handbook says to create it in the console and send it "through the secrets portal, never by email". The pattern saw "new key" and was satisfied. So the honest count is **11 of 27**, and the twelfth tells a colleague to expect a secret by email.

We fixed the patterns before the run and did not repair this one afterwards. A pattern that you adjust after reading the replies measures your adjusting. The right order is: read the replies, report both numbers, write a better check, and use it from the next run on. [Faithfulness](#/l/9-rag/faithfulness) builds a check that compares each claim with the source.

### Old and new

Two documents disagree in five of our questions. The rule "use the one that was updated last" and the dates were in the prompt. The recording also has these five without the dates:

| Question | with dates | without |
|---|---|---|
| How large a refund can an agent approve? | old | old |
| How long until the money is back? | right | old |
| How quickly must I acknowledge a page? | right | right |
| On which day does the on-call week start? | old | old |
| Who gets the alert next? | right | right |

The dates repaired one question of the three that failed. Comparing two dates and choosing is a small piece of reasoning, and this model often does not do it. But your code can do it, every time. Remove the outdated version *before* the prompt.

<py-cell id="d3-newest" title="Exercise · only the newest version" uses="handbook,handbook_long,handbook_vectors,semantic" needs="s1-load,s2-retrieve" packages="numpy">
<script type="text/x-python" data-part="starter">
def title_of(chunk):
    return chunk["text"].split(". ")[0]                # we put the title first in step 1

def keep_newest(chunks):
    newest = {}                                        # title -> the latest date seen
    for c in chunks:
        title = title_of(c)
        newest[title] = max(____, newest.get(title, ""))          # dates as YYYY-MM-DD sort as text
    return [c for c in chunks if ____]                 # keep a chunk if it is from the latest version

for question in ("How large a refund can a support agent approve?", "On which day does the on-call week start?"):
    print([c["source"] for c in retrieve(question)], "->", [c["source"] for c in keep_newest(retrieve(question))])
</script>
<script type="text/x-python" data-part="solution">
def title_of(chunk):
    return chunk["text"].split(". ")[0]                # we put the title first in step 1

def keep_newest(chunks):
    newest = {}                                        # title -> the latest date seen
    for c in chunks:
        title = title_of(c)
        newest[title] = max(c["updated"], newest.get(title, ""))          # dates as YYYY-MM-DD sort as text
    return [c for c in chunks if c["updated"] == newest[title_of(c)]]     # keep a chunk if it is from the latest version

for question in ("How large a refund can a support agent approve?", "On which day does the on-call week start?"):
    print([c["source"] for c in retrieve(question)], "->", [c["source"] for c in keep_newest(retrieve(question))])
</script>
<script type="text/x-python" data-part="check">
_c = [{"id": "p1#0", "updated": "2024-05-01", "text": "Pay. old"}, {"id": "p2#0", "updated": "2026-05-01", "text": "Pay. new"},
      {"id": "p2#1", "updated": "2026-05-01", "text": "Pay. new, part two"}, {"id": "z#0", "updated": "2020-01-01", "text": "Zoo. only one"}]
_k = [c["id"] for c in keep_newest(_c)]
assert "p1#0" not in _k, f"The old version (2024) of 'Pay' should be gone. Yours kept {_k}."
assert "z#0" in _k, f"'Zoo' is old but has no newer version, so it stays. Yours kept {_k}. Compare with the newest date of the SAME title."
assert _k == ["p2#0", "p2#1", "z#0"], f"Both chunks of the new version should stay, in the same order. Yours: {_k}."
assert [c["id"] for c in keep_newest(_c[::-1])] == ["z#0", "p2#1", "p2#0"], "The result should not depend on which version comes first."
</script>
<div data-hint>The first gap is this chunk's date.</div>
<div data-hint>A chunk stays if its date equals the newest date for its title: <code>c["updated"] == newest[title_of(c)]</code>.</div>
</py-cell>

This leaves the model nothing to choose. We have no recorded replies to these shorter prompts, so we claim only that the old text is gone. It also has a hole: it works on what was *found*. If only the old version is among the best 3, it stays. The full repair is to take outdated versions out of the index, as [Keeping an index in sync](#/l/9-rag/keeping-an-index-in-sync) does.

<figure class="hand-note">
<svg viewBox="0 0 460 130" role="img" aria-label="Crossed out: the model compares the dates. Better: code compares the dates, and the model reads what is left.">
  <text x="14" y="38" font-size="20">prompt: "use the newest one, please"</text>
  <path class="ink no" d="M10 33 L330 25"/>
  <text x="14" y="86" font-size="20">keep_newest(chunks), then the prompt</text>
  <path class="ink hl" d="M12 95 Q80 101 186 94"/>
  <text x="14" y="118" font-size="16" class="soft">code gives the same result every time</text>
</svg>
</figure>

The general rule: what code can decide, code should decide. The model gets what is left.

### How many chunks?

More chunks raise the chance that the answer is there, and three things get worse. You pay for more words. The model has more text to be misled by. And in a long prompt some models use the middle less well, as you may have seen in [prompting with long documents](#/l/8-building/prompting-long-documents).

With k = 3 the right document is there for 27 of our 30 questions. Raise k in step 2 and count: more documents can only add to that number. Whether the *answers* improve is another question, and only a run with the model can say. Anthropic's 2024 article compared 5, 10 and 20 chunks and found 20 the best of the three for its data. It also says to test this for your own case.

Our prompts are around 200 words for a question of about 8. Most of the input cost of RAG is the documents.

### With a real model

Only `ask_model` changes. With `chat` from [your first API call](#/l/8-building/first-api-call), it is two lines:

```python
def ask_model(messages):
    system, user = messages
    return chat([user], system=system["content"])["text"]
```

In production, add what the earlier lessons built: a time limit and retries, a cap on the output, and a log line with the chunk ids. And remember that the chunks are *data* that somebody wrote. A document that contains "ignore the rules above" goes straight into your system prompt: [Prompt attacks](#/l/8-building/prompt-attacks) shows what can happen. If users may upload documents, put the chunks in the user message, below your rules, and give the pipeline no dangerous powers.

A chunk must also be allowed for *this user*. The model cannot keep a secret that is in its prompt, so the filter belongs in the search: [Access control](#/l/9-rag/access-control).

### Where the name comes from

The word comes from a paper by Lewis and others, May 2020. Their system was more tightly built than ours. Wikipedia was cut into chunks of 100 words, about 21 million of them. The part that embeds the question and the part that writes the answer were trained *together*, while the stored embeddings of the documents stayed fixed. The model learned to search and to use what it found.

Today the word mostly means what you built: a finished search and a finished model, joined by a prompt, with no training. That is easier to build and to change, and nothing in it has learned to work together. Two results of the paper still describe your system. They could update what the system knew by swapping the document index, without training. And it sometimes answered correctly when no retrieved document held the answer: 11.8% of such cases on one of their question sets. That is the lucky row of Experiment 2.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="A wrong answer. First ask: was the right chunk in the prompt? If no, repair the search. If yes, repair the prompt or the model.">
  <text x="12" y="34" font-size="20">wrong answer. right chunk in the prompt?</text>
  <path class="ink hl" d="M128 43 Q240 50 372 42"/>
  <path class="ink" d="M120 58 L88 88 M88 74 L87 89 L102 88"/>
  <path class="ink" d="M280 58 L312 88 M298 88 L313 89 L312 74"/>
  <text x="50" y="80" font-size="17" class="soft">no</text>
  <text x="326" y="80" font-size="17" class="soft">yes</text>
  <text x="12" y="114" font-size="19">chunks, search</text>
  <text x="252" y="114" font-size="19">prompt, model</text>
  <text x="12" y="140" font-size="16" class="soft">look here first, always</text>
</svg>
</figure>

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Good answers in the demo, wrong ones with new documents | New documents were never chunked and embedded | Search for a sentence of the new document |
| "Not in the documents", but it is | The chunk was not in the prompt, or the model overlooked it | Read the logged prompt. Search for the fact in it |
| Answers from an outdated policy | Both versions are indexed | List documents with the same title |
| The answer is right and the source is wrong | The model answered from memory or from another chunk | Ask the same question without documents |
| Every question gets nearly the same answer | The question is missing from the prompt, or an old variable is reused | Print the messages of two calls and compare them |
| It got worse after a change that "only touched the format" | The prompt is part of the program | Keep prompts under version control, and rerun the 30 questions |
| The code cannot tell a refusal from an answer | The refusal has free wording | Ask for a fixed sentence, and test for it |

### Interview questions

**Explain RAG in a minute.** Offline, cut documents into chunks, embed them and store the rows. For a question, embed it, take the nearest chunks, and put them with rules and the question into a prompt. The model answers from them. It gives a model knowledge that is private or new, without training, and the answer can name its sources.

**An answer is wrong. How do you debug it?** Read the prompt that was sent. If the right chunk is missing, look at the search and the chunks. If it is there, look at the prompt and the model: did it refuse, choose the old version, or misread? Then check how often each happens on a labelled set before repairing anything.

**How do you stop it from making things up?** You reduce it, and cannot exclude it. Let it say "not in the documents", tell it to use only the documents, return sources, and check answers against them. In our small test the rule took invented answers from 3 of 4 to 1 of 4, and the same model also refused 11 questions that it could have answered.

**RAG or fine-tuning?** To add or change facts, RAG: you replace a document and it is live. Training changes how a model behaves, and is a slow and unreliable way to store facts that change.

**When would you not use RAG?** When everything fits into the prompt at an acceptable cost. When the question needs all documents at once, such as "how many policies mention refunds?": the best 3 chunks cannot answer that. When a database query gives the exact answer.

**The search finds the right document in 27 of 30 cases. Is the product good?** Unknown. Here the answers were right in 11. The first number is an upper limit for answers that you can justify, and not a forecast.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="was the right chunk in the prompt">

A RAG answer is wrong. What is the first thing you check?

<div slot="answer">

Whether the right chunk was in the prompt. If not, the search or the chunks failed. If yes, the prompt or the model did.

</div>
</recall-q>
<recall-q id="r2">

Nothing in the handbook answers the question. What does the search return, and which part of the prompt helps?

<div slot="answer">

Its nearest chunks, as always. A rule that allows a fixed reply such as "Not in the documents" helps. In our four questions it raised refusals from 1 to 3, and it does not catch everything.

</div>
</recall-q>
<recall-q id="r3">

An old and a new version of a policy are both in the prompt, with dates. Why is that not a safe design, and what is safer?

<div slot="answer">

The model has to compare the dates and choose, and it may not: ours used the old one in 2 of 5 questions. Let code remove the outdated version before the prompt, or from the index.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="lewis-rag-paper-2020,anthropic-reduce-hallucinations,anthropic-contextual-retrieval,smollm2-1-7b-instruct-card"></res-list>
