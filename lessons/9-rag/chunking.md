---
id: 9-rag/chunking
title: Chunking
build: Cut two long documents by size, by sentence and by structure, and count for how many of 14 questions the search still finds the answer.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["embedding", "context-window"]
widget: chunking
sources:
  - Smith and Troynikov, Evaluating Chunking Strategies for Retrieval | https://www.trychroma.com/research/evaluating-chunking | 2024-07-03
  - LangChain, recursive text splitter | https://docs.langchain.com/oss/python/integrations/splitters/recursive_text_splitter | opened 2026-12-26
  - OpenAI, Retrieval guide | https://developers.openai.com/api/docs/guides/retrieval | opened 2026-12-26
  - Anthropic, Introducing Contextual Retrieval | https://www.anthropic.com/engineering/contextual-retrieval | 2024-09-19
  - Yelp Engineering, Beyond the Menu Tree | https://engineeringblog.yelp.com/2026/05/beyond-menu-tree.html | 2026-05-27
---

The handbook articles you have searched so far are at most 51 words long. Real documents are not. A runbook covers ten subjects, and nobody wants all of it back as the answer to one question. So you cut documents into pieces, called **[[chunks|chunk]]**, and search the pieces. Where you cut decides what can be found, and a bad cut raises no error.

### What runs on this page

- **Two long documents** of the invented Brindle Lockers: an incident runbook (1,275 words) and a leave policy (713 words). They have headings, lists of steps and tables. We wrote them for this course.
- **14 questions**, each with its evidence: the exact pieces of the document that a reader needs. We wrote them before any search was run.
- **The search** is BM25 from [the first lesson of this module](#/l/9-rag/keyword-search-bm25). It runs live, so you can change the cuts and see the result at once.
- **Search by meaning** appears next to it as a recording: the nearest chunks, computed once on a server with all-MiniLM-L6-v2.

## Predict

<predict-q id="p-wait" kind="number" answer="15" accept="15">

The runbook was cut every 60 words. An engineer asks: "Pickup codes did not arrive. How long do I wait before I call it solved?" The search puts this chunk first:

> and not only some.
>
> Wait 15 minutes after the last failed attempt before you call it solved. Then ask support to try one real payment of 1 euro at a depot locker.
>
> **Pickup codes do not arrive**
>
> The codes leave by SMS and by email, through two different companies. It is rare that both stop at the same moment.

You read only this chunk. How many minutes do you answer?

<div slot="reveal">

**Most readers say 15, and it is wrong.** The 15 minutes belong to the section *before*, "Payments fail". Its heading went into another chunk. The runbook says 40 minutes for pickup codes, further down.

The search did its job: this chunk has all the right words. The cut put one section's advice next to another section's heading.

</div>
</predict-q>

## Play

The box cuts both documents again each time you change something. Three things to try:

1. It starts with the question from above. Find the two pieces the reader needs, and see where the cuts went.
2. Keep 60 words and press each way of cutting. For this question, which of the five is the only one that works?
3. Go back to **Fixed size** and move the slider to the right. At what size does the answer appear? How many words does the reader get then?

<chunk-lab id="cl" question="c12" chunker="fixed" size="60"></chunk-lab>

The player follows your last setting from the evidence to the three chunks.

<flow-player flow="chunk-search" input-from="#cl" title="Where did the evidence go?"></flow-player>

## The idea

A chunk has two readers with different needs.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="One chunk, two readers. The search wants a chunk about one thing, so small. The reader, a person or a model, wants a chunk that can be understood alone, so not too small.">
  <text x="176" y="34" font-size="23">one chunk</text>
  <path class="ink" d="M196 46 Q150 62 112 76 M124 64 L110 77 L128 79"/>
  <path class="ink" d="M250 46 Q298 62 336 76 M320 79 L338 77 L324 64"/>
  <text x="20" y="104" font-size="20">the search</text>
  <text x="20" y="128" font-size="17" class="soft">wants one subject:</text>
  <text x="20" y="150" font-size="17" class="soft">small</text>
  <text x="268" y="104" font-size="20">the reader</text>
  <text x="268" y="128" font-size="17" class="soft">must understand it alone:</text>
  <text x="268" y="150" font-size="17" class="soft">not too small</text>
  <path class="ink hl" d="M266 111 Q312 116 356 110"/>
</svg>
</figure>

- **The search** compares the question with the whole chunk. A chunk about five subjects matches none of them well.
- **The reader**, later a model, gets a few chunks and nothing else. A chunk that says "wait 15 minutes" and not *for what* is useless, or worse.

<catch-up id="embedding">

In this lesson: one chunk becomes one list of numbers. Five subjects in one chunk are averaged into one list.

</catch-up>

There are four common ways to cut:

| Way | Cuts | Weak spot |
|---|---|---|
| **Fixed size** | every n words | goes through sentences and table rows |
| **Whole sentences** | between sentences, as many as fit | separates a sentence from its heading |
| **Recursive** | at the largest break that is needed: paragraph, then line, then sentence, then word | the same |
| **By structure** | at headings, and repeats them in every chunk | needs clean headings in the source |

You know the difference from log files. Splitting a log every 4,096 bytes is easy and breaks records. Splitting it at record boundaries keeps each one whole. Repeating the headings is one more step: like a log line that carries its own request id, the chunk can be read alone.

<predict-q id="p-table" kind="choice">

A table has the header row "Level, First update, Next updates, …" and is cut between SEV1 and SEV2. The second chunk starts with "SEV2, 20 minutes, every 30 minutes". What is lost?

- Nothing, the numbers are all there
- <span data-correct>What each number means</span>
- The order of the rows

<div slot="reveal">

A row without its header is a list of values without field names. "20 minutes" could be the first update, or the time to repair. A chunker that knows about tables repeats the header row in each piece.

</div>
</predict-q>

## Code along

Four steps, in plain Python. Already loaded: the documents `RUNBOOK` and `LEAVE`, and `words(text)`, which counts words.

### Step 1: every n words

We do not split the text into a list of words and join it again, because that would lose the line breaks, and with them the tables. Instead we note where each word *starts*, and slice the text there.

<py-cell id="s1-fixed" title="Step 1 · fixed size" uses="handbook_long">
<script type="text/x-python" data-part="starter">
def fixed(text, size):
    starts = [m.start() for m in WORD.finditer(text)] + [len(text)]    # where each word begins, and the end
    last = len(starts) - 1
    chunks = []
    for i in range(0, last, ____):                    # the number of the first word of each chunk
        end = min(i + size, last)
        chunks.append(text[starts[i]:____].strip())   # up to where the next chunk begins
    return chunks

print(fixed("one two three four five six seven", 3))
pieces = fixed(RUNBOOK, 60)
print(len(pieces), "chunks. Number 12:")
print(pieces[12])
</script>
<script type="text/x-python" data-part="solution">
def fixed(text, size):
    starts = [m.start() for m in WORD.finditer(text)] + [len(text)]    # where each word begins, and the end
    last = len(starts) - 1
    chunks = []
    for i in range(0, last, size):                    # the number of the first word of each chunk
        end = min(i + size, last)
        chunks.append(text[starts[i]:starts[end]].strip())   # up to where the next chunk begins
    return chunks

print(fixed("one two three four five six seven", 3))
pieces = fixed(RUNBOOK, 60)
print(len(pieces), "chunks. Number 12:")
print(pieces[12])
</script>
<script type="text/x-python" data-part="check">
_t = fixed("one two three four five six seven", 3)
assert _t and _t[0] == "one two three", f"The first chunk of three words should be 'one two three'. Yours: {_t[:1]}. `end` is the number of a word. Where that word begins in the text is starts[end]."
assert len(_t) == 3, f"Seven words in threes give 3 chunks: 3 + 3 + 1. Yours gave {len(_t)}. The next chunk should start `size` words later."
assert _t == ["one two three", "four five six", "seven"], f"Expected 'one two three', 'four five six', 'seven'. Yours: {_t}."
_p = fixed(RUNBOOK, 60)
assert "".join("".join(_p).split()) == "".join(RUNBOOK.split()), "Some text of the runbook was lost or repeated between two chunks."
</script>
<div data-hint>The loop counts words. Chunk one starts at word 0, chunk two at word <code>size</code>.</div>
<div data-hint><code>range(0, last, size)</code>, and the slice ends at <code>starts[end]</code>.</div>
</py-cell>

Number 12 is the chunk that misled you in Predict.

### Step 2: whole sentences

Put sentences into a chunk until the next one would not fit. This is called packing, and the other chunkers use it too.

By hand, with at most 9 words: "Open the panel." (3) and "Hold the button for ten seconds." (6) make 9. "Wait for the light." (4) would make 13, so it starts a new chunk.

<py-cell id="s2-pack" title="Step 2 · pack whole sentences" uses="handbook_long">
<script type="text/x-python" data-part="starter">
def pack(pieces, size):
    chunks, current = [], ""
    for piece in pieces:
        if current and words(____) > size:      # would this piece still fit?
            chunks.append(current)
            current = ""
        current += piece
    chunks.append(____)                         # what is left at the end
    return [c.strip() for c in chunks if c.strip()]

def by_sentence(text, size):
    return pack(sentences(text), size)          # sentences() is supplied: it splits after . ! ? and after each line

print(by_sentence("Open the panel. Hold the button for ten seconds. Wait for the light.", 9))
print("-----")
print(by_sentence(RUNBOOK, 60)[15])
</script>
<script type="text/x-python" data-part="solution">
def pack(pieces, size):
    chunks, current = [], ""
    for piece in pieces:
        if current and words(current + piece) > size:      # would this piece still fit?
            chunks.append(current)
            current = ""
        current += piece
    chunks.append(current)                      # what is left at the end
    return [c.strip() for c in chunks if c.strip()]

def by_sentence(text, size):
    return pack(sentences(text), size)          # sentences() is supplied: it splits after . ! ? and after each line

print(by_sentence("Open the panel. Hold the button for ten seconds. Wait for the light.", 9))
print("-----")
print(by_sentence(RUNBOOK, 60)[15])
</script>
<script type="text/x-python" data-part="check">
_t = by_sentence("Open the panel. Hold the button for ten seconds. Wait for the light.", 9)
assert "Wait for the light." in " ".join(_t), f"The last sentence is missing: {_t}. After the loop, `current` still holds the last chunk. Append it."
assert _t == ["Open the panel. Hold the button for ten seconds.", "Wait for the light."], f"With 9 words, the first two sentences (3 + 6) fit together and the third starts a new chunk. Yours: {_t}. Count the words of the chunk WITH the new piece: current + piece."
assert max(map(words, by_sentence(RUNBOOK, 60))) <= 60, f"A chunk has {max(map(words, by_sentence(RUNBOOK, 60)))} words, more than the 60 allowed."
</script>
<div data-hint>Test the chunk as it would be with the new piece in it: <code>current + piece</code>.</div>
<div data-hint>When the loop ends, the last chunk was never appended: <code>chunks.append(current)</code>.</div>
</py-cell>

No sentence is broken any more. Now read the chunk in the output as if you had never seen the runbook. It says how long to wait. Does it say what for?

### Step 3: one section at a time, with its headings

`sections(text)` is supplied. It reads the Markdown headings and returns pairs: the path of headings, such as "Incident runbook > Payments fail", and the text below it. Cut that text if it is too long, and put the path in front of **every** piece.

<py-cell id="s3-structure" title="Step 3 · by structure" uses="handbook_long">
<script type="text/x-python" data-part="starter">
def by_headings(text, size):
    chunks = []
    for path, body in sections(text):
        room = size - words(____)                 # the headings count too
        for piece in recursive(body, room):       # supplied: paragraphs, then lines, then sentences
            chunks.append(____)                   # the path, a line break "\n", then the piece
    return chunks

for piece in by_headings(RUNBOOK, 60):
    if "call it solved" in piece:
        print("-----")
        print(piece)
</script>
<script type="text/x-python" data-part="solution">
def by_headings(text, size):
    chunks = []
    for path, body in sections(text):
        room = size - words(path)                 # the headings count too
        for piece in recursive(body, room):       # supplied: paragraphs, then lines, then sentences
            chunks.append(path + "\n" + piece)    # the path, a line break "\n", then the piece
    return chunks

for piece in by_headings(RUNBOOK, 60):
    if "call it solved" in piece:
        print("-----")
        print(piece)
</script>
<script type="text/x-python" data-part="check">
_p = by_headings(RUNBOOK, 60)
assert max(map(words, _p)) <= 60, f"A chunk has {max(map(words, _p))} words. The path takes up room as well: subtract words(path)."
_w = [c for c in _p if "Wait 40 minutes" in c]
assert _w and _w[0].startswith("Incident runbook > Pickup codes do not arrive"), f"The chunk with 'Wait 40 minutes' should start with its headings. Yours starts: {(_w or ['(not found)'])[0][:50]!r}"
assert _w[0].startswith("Incident runbook > Pickup codes do not arrive\nWait 40"), f"Put one line break between the path and the piece. Yours: {_w[0][:70]!r}"
assert all(any(c.startswith(path + "\n") for c in _p) for path, _ in sections(RUNBOOK)), "Every section should have at least one chunk that starts with its own path."
</script>
<div data-hint>Both gaps use <code>path</code>.</div>
<div data-hint><code>path + "\n" + piece</code></div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="A crossed-out chunk that says only: wait 15 minutes. Below it the same chunk with the path of headings in front: Incident runbook, Payments fail, wait 15 minutes.">
  <text x="16" y="40" font-size="20">Wait 15 minutes …</text>
  <path class="ink no" d="M12 35 L172 27"/>
  <text x="196" y="40" font-size="17" class="soft">after what?</text>
  <text x="16" y="92" font-size="20">Incident runbook &gt; Payments fail</text>
  <path class="ink hl" d="M14 101 Q160 108 312 100"/>
  <text x="16" y="124" font-size="20">Wait 15 minutes …</text>
  <text x="196" y="124" font-size="17" class="soft">a few words decide it</text>
</svg>
</figure>

The sentences about 15 and 40 minutes now say what they are about. The question from Predict is one of the 14 in the next step, and at 60 words the search now puts the chunk with "Wait 40 minutes" first.

### Step 4: count what can still be found

For each question: take the best 3 chunks, and ask if they hold the evidence. `holds(chunks, question)` is supplied. For a table row or a heading it wants both pieces **in one chunk**, because a reader cannot match a row with a header that is somewhere else.

<py-cell id="s4-count" title="Step 4 · 14 questions" uses="handbook_long,bm25">
<script type="text/x-python" data-part="starter">
def questions_found(chunker, size, k=3):
    chunks = [c for text in LONG_DOCS.values() for c in chunker(text, size)]    # both documents together
    index = build_index(dict(enumerate(chunks)))                                # chunk number -> text
    found = 0
    for q in LONG_QUESTIONS:
        best = [____ for i, score in search(q["text"], index)[:k]]              # the texts of the best k
        found += holds(____, q)                                                 # True counts as 1
    return found

for name, chunker in CHUNKERS.items():
    print(f"{name:10}", {size: questions_found(chunker, size) for size in (60, 120, 240)})
</script>
<script type="text/x-python" data-part="solution">
def questions_found(chunker, size, k=3):
    chunks = [c for text in LONG_DOCS.values() for c in chunker(text, size)]    # both documents together
    index = build_index(dict(enumerate(chunks)))                                # chunk number -> text
    found = 0
    for q in LONG_QUESTIONS:
        best = [chunks[i] for i, score in search(q["text"], index)[:k]]         # the texts of the best k
        found += holds(best, q)                                                 # True counts as 1
    return found

for name, chunker in CHUNKERS.items():
    print(f"{name:10}", {size: questions_found(chunker, size) for size in (60, 120, 240)})
</script>
<script type="text/x-python" data-part="check">
_got = questions_found(fixed, 60)
assert _got != 3, "You counted 3 for fixed chunks of 60 words: that is what ALL the chunks hold together. Pass the best k to holds, not all of them."
assert _got == 2, f"Fixed chunks of 60 words should find 2 of 14. Yours: {_got}. `best` should be a list of texts, chunks[i], and holds needs that list."
assert questions_found(by_structure, 60) == 11, f"Structure at 60 words should find 11. Yours: {questions_found(by_structure, 60)}."
assert questions_found(fixed, 60, k=1) == 2 and questions_found(by_structure, 60, k=1) == 9, "With k=1 only the best chunk may be used. Pass k on: [:k]."
</script>
<div data-hint><code>search</code> returns pairs of chunk number and score. The text is <code>chunks[i]</code>.</div>
<div data-hint><code>holds(best, q)</code></div>
</py-cell>

Questions whose evidence is in the best 3 chunks, out of our 14:

| | 60 words | 120 | 240 |
|---|---|---|---|
| fixed size | 2 | 6 | 12 |
| whole sentences | 5 | 10 | 11 |
| recursive | 9 | 10 | 12 |
| by structure | 11 | 12 | 13 |

At 60 words the way of cutting matters a lot. For 11 of the 14 questions, fixed chunks of 60 words hold no complete answer anywhere, so no search engine could repair it. At 240 words the four are close.

Be careful with the last row. Our evidence asks for the heading and the header row, and only that chunker adds them. So part of its lead is by design. Go deeper splits the counts by kind of question.

## Break it

<break-it id="b1">

**Experiment 1: make the chunks bigger.** The table says that fixed chunks of 240 words find 12 instead of 2. So why not cut large and stop thinking?

<predict-q id="b1-p" kind="choice">

A reader gets 3 chunks of 240 words instead of 3 of 60. Our two documents have 1,988 words in all. How much of everything does the reader now receive for one question?

- About 5%
- About 15%
- <span data-correct>About 35%</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · what larger chunks cost" uses="handbook_long,bm25">
<script type="text/x-python" data-part="starter">
total = sum(words(text) for text in LONG_DOCS.values())

for name in ("fixed", "structure"):
    for size in (60, 120, 240, 480):
        chunks = [c for text in LONG_DOCS.values() for c in CHUNKERS[name](text, size)]
        index = build_index(dict(enumerate(chunks)))
        found = read = 0
        for q in LONG_QUESTIONS:
            best = [chunks[i] for i, _ in search(q["text"], index)[:3]]
            found += holds(best, q)
            read += sum(map(words, best))
        read = read / len(LONG_QUESTIONS)
        print(f"{name:10} {size:4}   found {found:2} of 14   reader gets {read:5.0f} words, {read / total:.0%} of everything")
</script>
</py-cell>

<div slot="why">

**About 35%: 705 of 1,988 words**, against 176 with chunks of 60. At 480 words it is well over half. A search that returns most of the library always contains the answer.

In a real collection the share is tiny, but the cost per question is not. The reader is a model, and you pay for each word it reads, on every question. Four times the size is four times the text. The structure chunker found 12 with 233 words, where fixed chunks needed 705 for the same 12.

So never compare chunk sizes by what was found alone. Put the words read beside it.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: overlap.** A common repair for bad cuts is **[[overlap|chunk-overlap]]**: each chunk repeats the last part of the one before, so a sentence that is cut in one chunk is whole in the next. Here 12 of 60 words are repeated.

<predict-q id="b2-p" kind="choice">

One kind of question will still not be found at all. Which?

- A sentence that was cut in two
- A table row and its header
- <span data-correct>A sentence and the heading of its section</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · repeat a fifth" uses="handbook_long,bm25">
<script type="text/x-python" data-part="starter">
def kinds_found(chunks):
    index = build_index(dict(enumerate(chunks)))
    count = {}
    for q in LONG_QUESTIONS:
        best = [chunks[i] for i, _ in search(q["text"], index)[:3]]
        count[q["kind"]] = count.get(q["kind"], 0) + holds(best, q)
    return count

for overlap in (0, 12, 30):
    chunks = [c for text in LONG_DOCS.values() for c in fixed(text, 60, overlap)]
    count = kinds_found(chunks)
    print(f"overlap {overlap:2}: {len(chunks)} chunks, {sum(map(words, chunks))} words stored")
    print(f"            found {sum(count.values()):2} of 14  {count}")
</script>
</py-cell>

<div slot="why">

**The headings.** Overlap repeats the *neighbouring* words. That repairs cut sentences, and here it brings the count from 2 to 9. The heading about pickup codes stands 77 words above its "wait 40 minutes". That is not a neighbour, so all three heading questions stay lost.

The price is 24% more words to store and embed, and neighbours that say the same thing. Both can be among your best 3, and then one of the three places is wasted. With half of each chunk repeated, you store nearly twice the text and find 6 instead of 9.

</div>
</break-it>

## In real models

What we expect to last:

- **A chunk must be readable alone.** Whatever it needs, such as a heading, a header row, a product or a date, has to be inside it.
- **Cut where the author cut.** Headings and paragraphs are free information about what belongs together.
- **There is no best size.** It depends on the documents, the questions, and how much you can afford to send.
- **Measure with evidence, not with a feeling.** Write down the exact sentences that answer each question. Then every change to the cuts gets a number.

<right-now checked="2026-12-26">

**What some current documentation says.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

- **OpenAI** cuts files in its hosted search into chunks of 800 tokens with 400 tokens of overlap by default. You can set 100 to 4,096 tokens, and an overlap of at most half.
- **LangChain's** recursive splitter tries its separators "in order until the chunks are small enough". The default list is paragraph, line, space, then single characters. It does not include the full stop, which ours does.
- **Chroma's study** (July 2024) tested several ways on five sets of documents. It reports that some beat others "by up to 9% in recall", that a recursive splitter at 200 tokens without overlap "performs well", and that 800 with 400 overlap had "particularly poor recall-efficiency tradeoffs". Its authors call their own test small and not very diverse.
- **Anthropic** describes chunks as usually no more than a few hundred tokens, and says that size, boundaries and overlap all "can affect retrieval performance".

Sources: [OpenAI](https://developers.openai.com/api/docs/guides/retrieval) · [LangChain](https://docs.langchain.com/oss/python/integrations/splitters/recursive_text_splitter) · [Chroma](https://www.trychroma.com/research/evaluating-chunking) · [Anthropic](https://www.anthropic.com/engineering/contextual-retrieval)

</right-now>

### A team that did not cut at all

You may know this case from [semantic search](#/l/9-rag/semantic-search). Read it again with chunks in mind: short pieces did not work for them, and they chose something else.

<wild-card id="yelp-support-vectorstore"></wild-card>

**What to do with this as an engineer**

1. Print 20 chunks and read them. If you cannot tell what one is about, neither can a model.
2. Start with structure if your documents have headings, and with a recursive splitter if they do not.
3. Put the title and the headings in every chunk, and the header row in every piece of a table.
4. Label a small set of questions with exact evidence, and compare settings by what is found *and* by the words read.
5. Store with each chunk the document, its position, and the chunker's settings. A new setting means embedding everything again.

## Go deeper

### Recursive, from the inside

The recursive splitter follows one rule: use the largest break that is enough. Try to cut at blank lines. Pieces that are small enough are packed together. A piece that is still too long is cut again, with the next separator in the list. The word-by-word cut is only the last resort.

You have `pack` from step 2. The rest is one function that calls itself.

<py-cell id="d1-recursive" title="Exercise · the recursive splitter" uses="handbook_long" needs="s2-pack">
<script type="text/x-python" data-part="starter">
def split_down(text, size, separators=("\n\n", "\n", ". ", " ")):
    if words(text) <= size or not separators:
        return [text.strip()] if text.strip() else []
    first, *rest = separators
    parts = text.split(first)
    parts = [p + first for p in parts[:-1]] + parts[-1:]       # give each part its separator back
    chunks, small = [], []
    for part in parts:
        if words(part) <= size:
            small.append(part)                                 # wait: maybe the next one fits too
        else:
            chunks += pack(____, size)                         # first write out what was waiting
            chunks += split_down(____, size, ____)             # then cut the long one, with the finer separators
            small = []
    return chunks + pack(small, size)

text = "A short one.\n\nThis paragraph is too long. It has two sentences.\n\nThe end."
for size in (12, 6, 4):
    print(size, split_down(text, size))
</script>
<script type="text/x-python" data-part="solution">
def split_down(text, size, separators=("\n\n", "\n", ". ", " ")):
    if words(text) <= size or not separators:
        return [text.strip()] if text.strip() else []
    first, *rest = separators
    parts = text.split(first)
    parts = [p + first for p in parts[:-1]] + parts[-1:]       # give each part its separator back
    chunks, small = [], []
    for part in parts:
        if words(part) <= size:
            small.append(part)                                 # wait: maybe the next one fits too
        else:
            chunks += pack(small, size)                        # first write out what was waiting
            chunks += split_down(part, size, rest)             # then cut the long one, with the finer separators
            small = []
    return chunks + pack(small, size)

text = "A short one.\n\nThis paragraph is too long. It has two sentences.\n\nThe end."
for size in (12, 6, 4):
    print(size, split_down(text, size))
</script>
<script type="text/x-python" data-part="check">
_x = "A short one.\n\nThis paragraph is too long. It has two sentences.\n\nThe end."
_s = split_down(_x, 6)
assert _s and _s[0] == "A short one.", f"The first chunk should be the first paragraph. Yours: {_s[:2]}. Before you cut a long part, write out what waits in `small`, or the order is lost."
assert _s == ["A short one.", "This paragraph is too long.", "It has two sentences.", "The end."], f"With 6 words the long paragraph is cut between its two sentences. Yours: {_s}."
for _size in (20, 60, 150):
    assert split_down(RUNBOOK, _size) == recursive(RUNBOOK, _size), f"On the runbook with {_size} words your chunks differ from the supplied ones."
</script>
<div data-hint><code>small</code> holds the parts before this one. They must come first in the output.</div>
<div data-hint><code>split_down(part, size, rest)</code>. With <code>separators</code> instead of <code>rest</code> it would try the same cut for ever.</div>
</py-cell>

Look at size 4. "This paragraph is too long." has five words, so even the sentence is cut, and "long." stands alone. A size below your longest sentences guarantees such scraps.

The splitter knows nothing about headings. To it, "## Payments fail" is a short line. So the heading often ends up as the last line of the chunk *before* its section. At 60 words that happens to seven headings of the runbook. That is why recursive found none of the three heading questions.

### Tables

A table is the one place where cutting at line breaks is right and still not enough. Every group of rows needs the header, and the header takes room. A piece also needs the headings of its section, as in step 3. The exercise handles the header row only.

<py-cell id="d2-table" title="Exercise · repeat the header row" uses="handbook_long" needs="s2-pack">
<script type="text/x-python" data-part="starter">
def cut_table(table, size):
    head, rule, *rows = table.split("\n")
    top = head + "\n" + rule + "\n"
    room = size - ____                                      # what is left for rows
    groups = pack([row + "\n" for row in rows], room)       # as many whole rows as fit
    return [____ for group in groups]

table = next(block for block in LEAVE.split("\n\n") if block.startswith("|"))
print(words(table), "words in the whole table")
for piece in cut_table(table, 45):
    print("-----", words(piece), "words")
    print(piece)
</script>
<script type="text/x-python" data-part="solution">
def cut_table(table, size):
    head, rule, *rows = table.split("\n")
    top = head + "\n" + rule + "\n"
    room = size - words(top)                                # what is left for rows
    groups = pack([row + "\n" for row in rows], room)       # as many whole rows as fit
    return [top + group for group in groups]

table = next(block for block in LEAVE.split("\n\n") if block.startswith("|"))
print(words(table), "words in the whole table")
for piece in cut_table(table, 45):
    print("-----", words(piece), "words")
    print(piece)
</script>
<script type="text/x-python" data-part="check">
_table = next(block for block in LEAVE.split("\n\n") if block.startswith("|"))
_p = cut_table(_table, 45)
assert all(c.startswith("| Who | Paid leave") for c in _p), "Every piece should start with the header row: top + group."
assert max(map(words, _p)) <= 45, f"A piece has {max(map(words, _p))} words, more than 45. The header takes room in every piece: subtract words(top)."
assert all(sum(row in c for c in _p) == 1 for row in _table.split("\n")[2:]), "Every row should be in exactly one piece."
</script>
<div data-hint>The header and the line under it are in <code>top</code>. How many words is that?</div>
<div data-hint><code>words(top)</code>, and <code>top + group</code>.</div>
</py-cell>

For long tables, some teams go further and write one sentence per row: "Foster parent: 4 weeks of paid leave, tell us 2 weeks before." Each row is then readable alone, and search by meaning has a sentence to work with. We did not measure it here.

### The same counts, by kind of question

A single number hides why one way wins. Here are the 60-word chunks by kind, with both searches. The second one uses the recorded embeddings.

<py-cell id="d3-kinds" title="Try it · by kind, and by meaning" uses="handbook_long,bm25,chunk_runs">
<script type="text/x-python" data-part="starter">
size = 60                                      # 60, 120 or 240

def by_kind(found):                            # found: the best 3 chunks for each question, in order
    count = {"plain": 0, "cut": 0, "table": 0, "heading": 0}
    for q, chunks in zip(LONG_QUESTIONS, found):
        count[q["kind"]] += holds(chunks, q)
    return f"{sum(count.values()):2}  {count}"

print("questions of each kind: plain 3, cut 4, table 4, heading 3")
for name, chunker in CHUNKERS.items():
    chunks = all_chunks(chunker, size)
    index = build_index(dict(enumerate(chunks)))
    by_words = [[chunks[i] for i, _ in search(q["text"], index)[:3]] for q in LONG_QUESTIONS]
    print(f"{name:10} words    {by_kind(by_words)}")
    print(f"{'':10} meaning  {by_kind(nearest_chunks(name, size))}")
</script>
</py-cell>

| Found of 14, by meaning | 60 words | 120 | 240 |
|---|---|---|---|
| fixed size | 3 | 6 | 12 |
| whole sentences | 8 | 9 | 12 |
| recursive | 10 | 10 | 12 |
| by structure | 11 | 14 | 13 |

Three readings:

- **The order is the same with both searches.** At 60 and 120 words, fixed size is last and structure first. That fits the reason: a cut destroys the evidence before any search runs.
- **All of the structure chunker's lead over recursive at 60 words is in the heading questions.** It finds 3 of 3 and recursive 0 of 3, with either search. On the other 11 questions recursive finds 9 by words and 10 by meaning, and structure finds 8 with either. If your questions name the subject and your sentences do too, headings may buy you nothing.
- **"14 of 14" is not a promise.** With 14 questions, one lucky rank moves the count, and the same chunker at 240 words finds 13.

The recorded embeddings come from all-MiniLM-L6-v2, on a rented server with an Intel Xeon 6975P-C, on 25 December 2026.

### The same budget for everyone

Comparing "best 3" is unfair when chunks differ in size. The fairer rule is a budget: take the best chunks until 360 words are full.

<py-cell id="d4-budget" title="Try it · 360 words each" uses="handbook_long,bm25,chunk_runs">
<script type="text/x-python" data-part="starter">
budget = 360

for name, chunker in CHUNKERS.items():
    row = {}
    for size in (60, 120, 240):
        chunks = all_chunks(chunker, size)
        index = build_index(dict(enumerate(chunks)))
        found = 0
        for q in LONG_QUESTIONS:
            kept, used = [], 0
            for i, _ in search(q["text"], index):
                if used + words(chunks[i]) > budget:
                    break                                   # the next one does not fit: stop
                kept.append(chunks[i])
                used += words(chunks[i])
            found += holds(kept, q)
        row[size] = found
    print(f"{name:10} {row}")
</script>
</py-cell>

For fixed chunks, large still wins: 3, 6 and 11. One whole piece of 240 words beats six broken ones, even with the same number of words. For the structure chunker the size hardly matters: 12, 13 and 13. When the cuts are good, size becomes a detail. That is the most useful result on this page, and it comes from 14 questions, so test it on your own.

### How others score chunks

We ask a yes-or-no question: is the evidence there? Chroma's study counts words (tokens, in fact), which also punishes waste:

- **Recall**: how much of the evidence was returned.
- **Precision**: how much of what was returned is evidence.
- **IoU**, intersection over union: the shared words divided by all words in either. It is high only if both are.

By hand: the evidence is 20 words. The search returns 100 words, and 15 of the 20 are among them. Recall is 15 / 20 = 75%. Precision is 15 / 100 = 15%. The union is 100 + 20 − 15 = 105 words, so the IoU is 15 / 105, about 14%.

<figure class="hand-note">
<svg viewBox="0 0 460 160" role="img" aria-label="Evidence of 20 words and returned text of 100 words share 15 words. Recall 15 of 20, precision 15 of 100, IoU 15 of 105.">
  <path class="ink" d="M20 30 L120 30 L120 70 L20 70 Z"/>
  <path class="ink" d="M46 42 L330 42 L330 98 L46 98 Z"/>
  <text x="22" y="22" font-size="16">evidence, 20</text>
  <text x="196" y="76" font-size="17">returned, 100</text>
  <text x="70" y="62" font-size="18">15</text>
  <path class="ink hl" d="M66 68 Q82 72 96 67"/>
  <text x="20" y="130" font-size="18">recall 15/20   precision 15/100   IoU 15/105</text>
  <text x="20" y="152" font-size="15" class="soft">not to scale</text>
</svg>
</figure>

Overlap looks good on recall and bad on IoU, because the repeated words count as returned twice and needed once. [Retrieval metrics](#/l/9-rag/retrieval-metrics) has the versions of recall and precision that count whole documents.

### Do better chunks give better answers?

We expected yes, and our recording does not show it. A small open model, SmolLM2-1.7B-Instruct, got the best 3 chunks of 60 words (by BM25) for four of the questions, one of each kind. That is 16 replies, recorded on a rented server with an AMD EPYC 9V45 on 25 December 2026.

<py-cell id="d5-replies" title="Try it · 16 recorded replies" uses="handbook_long,bm25,chunk_runs,rag,rag_runs">
<script type="text/x-python" data-part="starter">
for q in LONG_QUESTIONS:
    if q["id"] not in LONG_FACTS:
        continue
    print("\n" + q["text"])
    for name, chunker in CHUNKERS.items():
        chunks = all_chunks(chunker, 60)
        index = build_index(dict(enumerate(chunks)))
        best = [chunks[i] for i, _ in search(q["text"], index)[:3]]
        reply = recorded(f"chunk-{name}/{q['id']}")
        there = "evidence" if holds(best, q) else "no evid."
        print(f"   {name:10} {there}  {mark(reply, LONG_FACTS[q['id']]):10} {reply}")
</script>
</py-cell>

The evidence was in the prompt 10 times, and 1 of those 10 replies was right. It was missing 6 times, and 3 of those 6 were right. The structure chunker delivered all four, and none of its four replies was right. For "How soon must the first update of a SEV2 be posted?" the table row with "20 minutes" was in front of the model, under its header, and it answered 10 minutes: the row above.

What can you take from this?

- **Not** that bad chunks are better. With 16 replies from one small model, the difference could be luck. The three right answers without evidence are the same sentence about payments, "Wait 15 minutes", found without its heading. It happened to be the right sentence.
- **Evidence in the prompt is necessary for a justified answer, and not sufficient.** Here the reader is the weak part. [The next lesson](#/l/9-rag/rag-from-scratch) builds the whole pipeline and learns to tell which part failed.
- **Measure the parts separately.** If you had only looked at the final answers, you would have concluded that chunking does not matter, or worse, chosen fixed size.

### Tokens, not words

We count words, because you can check them by eye. Models count [[tokens|token]], and a chunk's size is normally given in tokens. English text has more tokens than words, and codes and tables have many more.

This matters at one hard limit. An embedding model reads a fixed number of tokens and ignores the rest without a warning. For our model the original model card says that text beyond 256 word pieces is cut. The converted version that we recorded with sets 512 in its tokenizer file. The same model name, two limits. So count with the tokenizer you run, and check the longest chunk before you embed.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| The right section is found, with the wrong number in the answer | Two sections share a chunk, or the heading is in another one | Print the chunk. Can you tell what it is about? |
| Table questions fail | Rows without the header row | Search your chunks for ones that start with a table row |
| The end of long chunks is never found | The chunk is longer than the embedding model reads | Count tokens of the longest chunk |
| The best 3 say nearly the same thing | Large overlap | Compare neighbours, and drop repeats before the prompt |
| Chunks of three words | A splitter that never packs small pieces, or a size below one sentence | Print the shortest 20 chunks |
| Sentences end after "approx." or "e.g." | The sentence splitter trusts every full stop. Ours does | Read chunks that start in lower case |
| After a new setting, old answers come back | Old chunks are still in the index | Store the chunker's settings with each chunk, and delete by document |

### Interview questions

**How would you chunk our documentation?** By its headings, with the path of headings in front of every chunk, long sections cut between paragraphs, and tables cut between rows with the header repeated. Then I would label some questions with exact evidence and compare two or three sizes, with words read next to what was found.

**Small or large chunks?** Small ones are about one thing, so they match precisely, and they are cheap to send. Large ones are more often complete. If the small ones carry their context, they win on cost. You can also search small ones and send the larger part around them: [Parent and child chunks](#/l/9-rag/parent-child-chunks).

**What does overlap fix, and what not?** It fixes an answer that a cut went through. It does not bring back a heading or a header row far above. It costs storage, and repeats text in the results.

**A user gets the wrong waiting time from the assistant. Where do you look?** At the chunks that were in the prompt. If the right sentence is there with its heading, the model failed. If it is there without its heading, the chunker failed. If it is somewhere else, the search failed. If it is in no chunk, it was cut or never loaded.

**Can a model help to write the chunks?** Yes. One published method lets a model write a line of context for each chunk before it is indexed: [Contextual retrieval](#/l/9-rag/contextual-retrieval). It costs one model call per chunk. A heading path is free, so try that first.

**How do you compare two chunkers fairly?** The same questions, the same search, the same budget of words. Labels must be pieces of the document and not chunk numbers, because chunk numbers mean something else for each chunker.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="its headings">

A chunk says: "Wait 15 minutes after the last failed attempt." What is missing, and how do you make sure that it is there?

<div slot="answer">

What it is about. Put the path of headings, such as "Incident runbook > Payments fail", in front of every chunk of the section.

</div>
</recall-q>
<recall-q id="r2">

What does overlap repair, and what does it not?

<div slot="answer">

It repairs a sentence that a cut went through, because the neighbour repeats the words. It does not bring back a heading or a table header that stands further away.

</div>
</recall-q>
<recall-q id="r3">

Chunks of 240 words find more answers than chunks of 60. What else must you look at before you choose 240?

<div slot="answer">

How many words the reader gets for each question. In our test 3 large chunks were about 35% of all the text. Compare at the same budget of words.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="chroma-evaluating-chunking,langchain-recursive-splitter,openai-retrieval-guide,anthropic-contextual-retrieval"></res-list>
