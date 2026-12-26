---
id: 9-rag/parent-child-chunks
title: Better RAG 5: parent and child chunks
build: Search small pieces, send the section around them, and count on 14 questions what that finds and what it costs in words.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["embedding", "context-window", "python-comprehensions"]
widget: parent-child-chunks
sources:
  - LlamaIndex, Auto Merging Retriever | https://developers.llamaindex.ai/python/examples/retrievers/auto_merging_retriever/ | opened 2026-12-26
  - LlamaIndex, source of AutoMergingRetriever | https://github.com/run-llama/llama_index/blob/main/llama-index-core/llama_index/core/retrievers/auto_merging_retriever.py | opened 2026-12-26
  - LlamaIndex, Metadata Replacement and Node Sentence Window | https://developers.llamaindex.ai/python/examples/node_postprocessor/metadatareplacementdemo/ | opened 2026-12-26
  - LangChain, ParentDocumentRetriever | https://reference.langchain.com/python/langchain-classic/retrievers/parent_document_retriever/ParentDocumentRetriever | opened 2026-12-26
---

In [Chunking](#/l/9-rag/chunking) one number had to do two jobs. The size of a chunk decided what the search could match, and it also decided what the model got to read. Those jobs want different sizes. A small piece is about one thing, so a match on it means something. A large piece brings the table header, the exception and the sentence after.

So use two sizes. Search the small pieces. When one is found, send the larger piece it came from.

### What runs on this page

- **The documents and the 14 questions of [Chunking](#/l/9-rag/chunking).** An incident runbook and a leave policy of the invented Brindle Lockers. We wrote both, and marked for each question the exact pieces of text that a reader needs.
- **The search** is BM25, which scores shared words. It runs live. No embedding model runs on this page, and the idea is the same with one.
- **"Answered"** means: the texts that were sent hold all the evidence. No model writes an answer here.

## Predict

<predict-q id="p-send" kind="choice">

The runbook was cut into pieces of up to 60 words. An engineer asks: "120 lockers are offline. What do I do first?" The best piece of all 42 is this one:

> **Lockers lose the network**
>
> A locker without a connection keeps working with the codes it already holds, for up to 6 hours. […] The number of lockers without a connection tells you what to do next.
>
> | Lockers offline | Likely cause | First action | Call |

It ends there. The rows of the table are in the next piece, which is not among the best three. What is the cheapest repair?

- Send the best 10 pieces instead of 3
- Get a better search
- <span data-correct>Keep this match, and send the whole section it came from</span>

<div slot="reveal">

**Send the section.** The search did its work: it found the right place. The row says "51 to 400", and the question says 120. A word search cannot see that these belong together, so more pieces are a gamble. But we know where the found piece came from, and the missing row is right behind it.

</div>
</predict-q>

## Play

The box opens on that question. Every block is a child. A coloured edge means the search found it, and grey text is not sent. Three things to try:

1. Change the rule to **Always the parent**. What happens to the row for 51 to 400 lockers, and to the number of words?
2. Now choose **more than half**. Two of the four children were found. Is that enough?
3. Make the children 15 words small, with "only the children found". Read what the model would get.

<family-lab id="family"></family-lab>

The player walks through your setting.

<flow-player flow="small-to-big" input-from="#family" title="From small pieces to the section"></flow-player>

## The idea

Two kinds of chunk, and one link between them:

- A **[[child chunk|child-chunk]]** is small. It is in the search index. It carries the id of its parent.
- A **[[parent chunk|parent-chunk]]** is the larger piece that the child was cut from. It is *not* in the search index. It sits in an ordinary table and is fetched by id.

The search returns children. You look up their parents, remove repeats, and send the parents. That is all. People call it small-to-big retrieval, or parent document retrieval.

You know this from databases. The index is small and made for finding. The row is large and made for reading. The index holds a key that leads to the row. The comparison stops at one point: a database index points to exactly the row you asked for, while a child only says "probably around here".

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="A question is matched with a small child. The child's parent id leads to the whole section, and the section goes to the model.">
  <text x="14" y="30" font-size="19">question</text>
  <path class="ink" d="M40 40 L40 62 M33 53 L40 64 L47 53"/>
  <text x="14" y="88" font-size="19">child: search this</text>
  <path class="ink" d="M40 98 L40 120 M33 111 L40 122 L47 111"/>
  <text x="58" y="116" font-size="16" class="soft">parent id</text>
  <text x="14" y="146" font-size="19">parent: send this</text>
  <path class="ink hl" d="M12 155 Q80 161 160 154"/>
  <text x="14" y="192" font-size="16" class="soft">two jobs, two sizes</text>
</svg>
</figure>

There is a middle way. Sending the parent for a single hit can be wasteful, and it may be right when half of its children were found. **[[Auto-merging|auto-merging]]** does that: it swaps children for their parent only when enough of them were found.

<predict-q id="p-dedupe" kind="number" answer="2" accept="2">

The best three children have the parents `runbook/06`, `runbook/06` and `runbook/07`. How many texts should go to the model?

<div slot="reveal">

**2.** Two children share a parent. Fetch it once. So "the best 3 children" gives you *at most* 3 parents. On our 14 questions it gives 34 instead of 42, about 2.4 per question.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `PARENTS`, a dictionary with the 17 sections of the two documents. A key is like `incident-runbook/06`. The value starts with a line of headings, and then comes the text.

### Step 1: children that know their parent

`by_sentence(text, size)` from the chunking lesson joins whole sentences up to `size` words. A table row counts as a sentence.

<py-cell id="s1-children" title="Step 1 · cut the sections" uses="handbook_long,bm25,parent_child">
<script type="text/x-python" data-part="starter">
def make_children(parents, size):
    kids = {}
    for pid, text in parents.items():
        heading, body = text.split("\n", 1)
        for i, piece in enumerate(by_sentence(body, size)):
            kids[f"{pid}#{i:02}"] = {"parent": ____,                      # the way back
                                     "text": ____ + "\n" + piece}         # a child must be readable alone
    return kids

kids = make_children(PARENTS, 60)
print(len(PARENTS), "parents,", len(kids), "children")
for cid in ("incident-runbook/06#00", "incident-runbook/06#01"):
    print(f"\n[{cid}, parent {kids[cid]['parent']}]\n{kids[cid]['text']}")
</script>
<script type="text/x-python" data-part="solution">
def make_children(parents, size):
    kids = {}
    for pid, text in parents.items():
        heading, body = text.split("\n", 1)
        for i, piece in enumerate(by_sentence(body, size)):
            kids[f"{pid}#{i:02}"] = {"parent": pid,                       # the way back
                                     "text": heading + "\n" + piece}      # a child must be readable alone
    return kids

kids = make_children(PARENTS, 60)
print(len(PARENTS), "parents,", len(kids), "children")
for cid in ("incident-runbook/06#00", "incident-runbook/06#01"):
    print(f"\n[{cid}, parent {kids[cid]['parent']}]\n{kids[cid]['text']}")
</script>
<script type="text/x-python" data-part="check">
_k = make_children({"d/00": "Doc > Part\nOne two. Three four. Five six."}, 4)
assert list(_k) == ["d/00#00", "d/00#01"], f"At 4 words, three sentences of two words give two children. You have {list(_k)}."
assert _k["d/00#01"]["parent"] == "d/00", f"The parent field holds the parent's id, 'd/00'. You have {_k['d/00#01']['parent']!r}. In the loop that id is called pid."
assert _k["d/00#01"]["text"] == "Doc > Part\nFive six.", f"Every child starts with the heading line, so that it can be found and read alone. You have {_k['d/00#01']['text']!r}."
</script>
<div data-hint>Both values are already in the loop, under a name of their own.</div>
<div data-hint><code>pid</code> and <code>heading</code></div>
</py-cell>

Read the two children. The first ends with the header row, the second starts with the data rows. Neither answers "120 lockers are offline" alone.

### Step 2: from small to big

`search(question, index)` returns pairs of id and score, best first. Your function gets the ids.

<py-cell id="s2-big" title="Step 2 · children in, parents out" uses="handbook_long,bm25,parent_child" needs="s1-children">
<script type="text/x-python" data-part="starter">
def small_to_big(hits, kids):
    """The parents of these children. Each parent once, in the order of its best child."""
    parents = []
    for cid in hits:
        pid = ____
        if ____:
            parents.append(pid)
    return parents

index = index_children(kids)
question = "120 lockers are offline. What do I do first?"
hits = [cid for cid, score in search(question, index)[:3]]
print("found:", hits)
print("send: ", small_to_big(hits, kids))
for pid in small_to_big(hits, kids):
    print(f"\n[{pid}, {words(PARENTS[pid])} words]\n{PARENTS[pid]}")
</script>
<script type="text/x-python" data-part="solution">
def small_to_big(hits, kids):
    """The parents of these children. Each parent once, in the order of its best child."""
    parents = []
    for cid in hits:
        pid = kids[cid]["parent"]
        if pid not in parents:
            parents.append(pid)
    return parents

index = index_children(kids)
question = "120 lockers are offline. What do I do first?"
hits = [cid for cid, score in search(question, index)[:3]]
print("found:", hits)
print("send: ", small_to_big(hits, kids))
for pid in small_to_big(hits, kids):
    print(f"\n[{pid}, {words(PARENTS[pid])} words]\n{PARENTS[pid]}")
</script>
<script type="text/x-python" data-part="check">
_k = {"b/1#0": {"parent": "b/1"}, "a/1#0": {"parent": "a/1"}, "a/1#1": {"parent": "a/1"}}
_got = small_to_big(["b/1#0", "a/1#1", "a/1#0"], _k)
assert _got != ["b/1", "a/1", "a/1"], "The parent a/1 is in the list twice. Add it only if it is not there yet."
assert _got == ["b/1", "a/1"], f"Expected ['b/1', 'a/1']: the parent of the best child comes first. You returned {_got}. Do not sort, and do not use a set, which forgets the order."
assert small_to_big([], _k) == [], "No hits, no parents."
</script>
<div data-hint>The child's record is <code>kids[cid]</code>, a dictionary with the keys <code>parent</code> and <code>text</code>.</div>
<div data-hint><code>kids[cid]["parent"]</code> and <code>pid not in parents</code></div>
</py-cell>

The row "51 to 400 | one mobile company | switch to the second SIM from the console" is now in the text, under its header row. The search never found that row. It found the neighbour: two of the three hits are `06#00` and `06#03`, the third is `07#01`. So two texts go out, of 198 and 87 words, 285 in all. The row sits in `06#01`.

### Step 3: count it

One question proves nothing, so ask all 14. A question counts as answered when `holds(chunks, q)` says that the texts together contain the evidence. Count the words too, because larger texts always win when nobody looks at the size.

<py-cell id="s3-count" title="Step 3 · found, and at what price" uses="handbook_long,bm25,parent_child" needs="s2-big">
<script type="text/x-python" data-part="starter">
def report(way, kids, k):
    """way(hits) returns the ids to send. -> (questions answered, words sent per question)"""
    texts = {**PARENTS, **{cid: kid["text"] for cid, kid in kids.items()}}
    index, found, sent = index_children(kids), 0, 0
    for q in LONG_QUESTIONS:
        hits = [cid for cid, score in search(q["text"], index)[:k]]
        chunks = [texts[i] for i in ____]
        found += holds(chunks, q)
        sent += ____                                      # the words of all chunks together
    return found, round(sent / len(LONG_QUESTIONS))

print("                    answered  words")
print("the 3 children:     %5d of 14  %4d" % report(lambda hits: hits, kids, 3))
print("their parents:      %5d of 14  %4d" % report(lambda hits: small_to_big(hits, kids), kids, 3))
</script>
<script type="text/x-python" data-part="solution">
def report(way, kids, k):
    """way(hits) returns the ids to send. -> (questions answered, words sent per question)"""
    texts = {**PARENTS, **{cid: kid["text"] for cid, kid in kids.items()}}
    index, found, sent = index_children(kids), 0, 0
    for q in LONG_QUESTIONS:
        hits = [cid for cid, score in search(q["text"], index)[:k]]
        chunks = [texts[i] for i in way(hits)]
        found += holds(chunks, q)
        sent += sum(words(c) for c in chunks)             # the words of all chunks together
    return found, round(sent / len(LONG_QUESTIONS))

print("                    answered  words")
print("the 3 children:     %5d of 14  %4d" % report(lambda hits: hits, kids, 3))
print("their parents:      %5d of 14  %4d" % report(lambda hits: small_to_big(hits, kids), kids, 3))
</script>
<script type="text/x-python" data-part="check">
_c = report(lambda hits: hits, kids, 3)
_p = report(lambda hits: small_to_big(hits, kids), kids, 3)
assert _c != _p, f"Both ways give {_c}. Send what way(hits) returns, not the hits themselves."
assert _c[1] > 20, f"Your children have {_c[1]} words per question. Count words with words(c), not the number of chunks."
assert _c == (10, 170), f"Children only should give (10, 170). You have {_c}. Add up words(c) for every chunk."
assert _p == (13, 299), f"Parents should give (13, 299). You have {_p}."
</script>
<div data-hint><code>way</code> is a function. Give it the hits and it returns what to send.</div>
<div data-hint><code>way(hits)</code> and <code>sum(words(c) for c in chunks)</code></div>
</py-cell>

From 10 to 13 of 14, for 299 words instead of 170. The three that were gained are all questions about tables, where row and header row had been parted.

The one that is still missing is "How much am I paid during a long illness?" The text says "Your pay stays the same for the first 8 weeks", under "Sick leave". No child of that section is among the best three. A parent can only come along if one of its children was found.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="Three children: 10 of 14 answered with 170 words. Their parents: 13 of 14 with 299 words. No child found means no parent.">
  <text x="14" y="32" font-size="18">3 children</text><text x="150" y="32" font-size="18">10 of 14</text><text x="260" y="32" font-size="18">170 words</text>
  <text x="14" y="66" font-size="18">their parents</text><text x="150" y="66" font-size="18">13 of 14</text><text x="260" y="66" font-size="18">299 words</text>
  <path class="ink hl" d="M148 75 Q190 81 226 74"/>
  <text x="14" y="112" font-size="17" class="soft">no child found, no parent sent</text>
</svg>
</figure>

### Step 4: only when enough children agree

Now the rule in the middle. For each parent, divide the children found by all its children. Above `ratio`, send the parent. Otherwise, send the child as it is.

By hand: a section has 4 children and 2 were found. 2 / 4 = 0.5. With ratio 0.5 that is *not* more than the ratio, so the children stay.

<py-cell id="s4-merge" title="Step 4 · auto-merging" uses="handbook_long,bm25,parent_child" needs="s3-count">
<script type="text/x-python" data-part="starter">
def auto_merge(hits, kids, ratio=0.5):
    out = []
    for cid in hits:
        pid = kids[cid]["parent"]
        family = [c for c in kids if kids[c]["parent"] == pid]        # all children of this parent
        found = [c for c in hits if c in family]
        out.append(____ if ____ > ratio else ____)
    return list(dict.fromkeys(out))                                   # each id once, order kept

print("send the parent above   answered  words")
for ratio in (0, 0.25, 0.5, 0.75):
    print("%13d%% found %10d of 14  %4d" % (100 * ratio, *report(lambda hits: auto_merge(hits, kids, ratio), kids, 3)))
</script>
<script type="text/x-python" data-part="solution">
def auto_merge(hits, kids, ratio=0.5):
    out = []
    for cid in hits:
        pid = kids[cid]["parent"]
        family = [c for c in kids if kids[c]["parent"] == pid]        # all children of this parent
        found = [c for c in hits if c in family]
        out.append(pid if len(found) / len(family) > ratio else cid)
    return list(dict.fromkeys(out))                                   # each id once, order kept

print("send the parent above   answered  words")
for ratio in (0, 0.25, 0.5, 0.75):
    print("%13d%% found %10d of 14  %4d" % (100 * ratio, *report(lambda hits: auto_merge(hits, kids, ratio), kids, 3)))
</script>
<script type="text/x-python" data-part="check">
_k = {f"a#{i}": {"parent": "a"} for i in range(4)} | {f"b#{i}": {"parent": "b"} for i in range(2)}
assert auto_merge(["a#0", "a#1", "a#2"], _k) == ["a"], f"3 of 4 children is 75%, more than half: send the parent once. You have {auto_merge(['a#0', 'a#1', 'a#2'], _k)}."
assert auto_merge(["a#0", "a#1"], _k) == ["a#0", "a#1"], f"2 of 4 is exactly half, which is not MORE than half: the children stay. You have {auto_merge(['a#0', 'a#1'], _k)}. Divide by all children of the parent, not by the number of hits."
assert auto_merge(["b#1", "a#0"], _k, ratio=0.25) == ["b", "a#0"], f"b has 1 of 2, a has 1 of 4. At 0.25 only b is above. You have {auto_merge(['b#1', 'a#0'], _k, ratio=0.25)}."
</script>
<div data-hint>The share is <code>len(found) / len(family)</code>. If it is above the ratio, the parent's id goes out, else the child's.</div>
<div data-hint><code>pid if len(found) / len(family) > ratio else cid</code></div>
</py-cell>

Look at the row for 50%, the default in the library this rule comes from. It answers 10 questions, exactly what the children alone did, with 175 words. Our sections have at most four children, and the search takes three. So "more than half" is hard to reach. At 25% it answers 13, with 270 words instead of 299. **The ratio only means something together with the size of the children and the number you take.** Measure it. Do not copy it.

## Break it

### Experiment 1: forget to remove repeats

<break-it id="b1">

A colleague writes the lookup in one line: for every child, its parent. Nobody notices the repeats.

<predict-q id="b1-p" kind="choice">

What changes in the report for the parents (13 of 14 answered, 299 words)?

- Fewer questions are answered
- <span data-correct>The same questions are answered, with more words</span>
- Nothing changes

<div slot="reveal">

**The same 13, with more words.** Run the cell to see how many more.

</div>
</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · one line too short" uses="handbook_long,bm25,parent_child">
<script type="text/x-python" data-part="starter">
kids = make_children(PARENTS, 60)
one_line = lambda hits: [kids[cid]["parent"] for cid in hits]

print("each parent once:  ", report(lambda hits: small_to_big(hits, kids), kids, 3))
print("one per child:     ", report(one_line, kids, 3))

hits = [cid for cid, score in search("Pickup codes did not arrive. How long do I wait before I call it solved?", index_children(kids))[:3]]
print(one_line(hits))
</script>
</py-cell>

<div slot="why">

382 words instead of 299, 28% more, for nothing. For the pickup codes all three children come from one section, so the model gets the same section three times. No test fails, because the evidence is there. You see it only in the bill, or when you print a prompt.

There is a second loss that the count does not show. If your prompt has room for three texts, the copies take the places of two others. The same happens with overlapping parents and with [near-duplicates](#/l/9-rag/cleaning-and-metadata).

</div>
</break-it>

### Experiment 2: the whole document as parent

<break-it id="b2">

If a section is better than a sentence, is the whole document better still? Make each document the parent.

<predict-q id="b2-p" kind="number" answer="1449" accept="1449" tolerance="250">

The runbook has 1,275 words and the policy 713. How many words per question will be sent, on average, for the documents of the best three children?

<div slot="reveal">

**1,449.** For many questions the three children come from both documents. Then everything is sent: 1,988 words.

</div>
</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the largest parent" uses="handbook_long,bm25,parent_child">
<script type="text/x-python" data-part="starter">
kids = make_children(PARENTS, 60)

def whole_documents(hits):
    names = dict.fromkeys(kids[cid]["parent"].split("/")[0] for cid in hits)
    return [LONG_DOCS[name] for name in names]           # report also takes whole texts

print("sections: ", report(lambda hits: small_to_big(hits, kids), kids, 3))
print("documents:", report(whole_documents, kids, 3))
</script>
</py-cell>

<div slot="why">

14 of 14, a perfect score, with almost five times the words of the sections. Our count asks "is the evidence in there somewhere?", and the answer for "everything" is always yes. So never read that number without the words beside it.

For two short documents this may even be fine. [Long context and caching](#/l/9-rag/long-context-and-caching) works out when sending everything is the cheaper choice. For a manual of 300 pages it is not possible at all. The parent has to be a part that a person would read as a unit: a section, a function, a clause of a contract.

</div>
</break-it>

## In real models

What we expect to last:

- **Finding and reading are two jobs.** You may choose a size for each.
- **The parent never repairs a miss.** If no child is found, the section stays at home. That needs better search: [hybrid search](#/l/9-rag/hybrid-search) or [reranking](#/l/9-rag/reranking).
- **Report two numbers.** Questions answered, and words sent.
- **The natural parent is what the author made.** A section has a beginning and an end. A window of 2,000 characters has neither.

<right-now checked="2026-12-26">

**What two libraries do.** Read on 26 December 2026, not run by us. <claim-tag kind="documented"></claim-tag>

- **LlamaIndex** has an `AutoMergingRetriever`. Its example cuts three levels by default, of 2048, 512 and 128 tokens. Only the smallest, "the leaf nodes", are in the vector store. The others come from a document store. In the source the default for `simple_ratio_thresh` is 0.5, and the test is "ratio greater than threshold", as in your step 4.
- Its example also compares the merged version with the plain one, by letting a model grade the answers. The scores for correctness are 4.27 and 4.21 of 5, and those for relevancy and faithfulness are equal. The page says: "The results are roughly the same."
- **LangChain** has a `ParentDocumentRetriever` in its package `langchain-classic`. Its description names the two conflicting wishes: small documents "so that their embeddings can most accurately reflect their meaning", and documents "long enough that the context of each chunk is retained". If you give no parent splitter, the parent is the whole raw document. You have just seen what that costs.

Sources: [LlamaIndex example](https://developers.llamaindex.ai/python/examples/retrievers/auto_merging_retriever/) · [LlamaIndex source](https://github.com/run-llama/llama_index/blob/main/llama-index-core/llama_index/core/retrievers/auto_merging_retriever.py) · [LangChain](https://reference.langchain.com/python/langchain-classic/retrievers/parent_document_retriever/ParentDocumentRetriever)

</right-now>

### Is it better than searching the sections directly?

That is the comparison most articles leave out. If you send sections anyway, why not put the sections in the index and forget the children?

<py-cell id="r1-direct" title="Try it · no children at all" uses="handbook_long,bm25,parent_child">
<script type="text/x-python" data-part="starter">
kids = make_children(PARENTS, 60)
big = build_index(PARENTS)                      # the sections themselves are searched
for k in (1, 2, 3):
    sent = [[PARENTS[pid] for pid, score in search(q["text"], big)[:k]] for q in LONG_QUESTIONS]
    found = sum(holds(chunks, q) for chunks, q in zip(sent, LONG_QUESTIONS))
    print(f"best {k} sections directly:     {found} of 14, {sum(words(c) for chunks in sent for c in chunks) / 14:.0f} words")
for k in (1, 3):
    print(f"parents of the best {k} children: %d of 14, %d words" % report(lambda hits: small_to_big(hits, kids), kids, k))
</script>
</py-cell>

Three sections directly: 13 of 14 with 351 words. Parents of three children: 13 of 14 with 299. With one text each it is 11 with 135 words against 12 with 142. So here the children save some words, or gain one question. **With 14 questions, that is no proof that they help.** One question more or less can be luck. And no model wrote an answer, so these counts give no percentage for better answers. Measure that on your own questions.

Why is the gain so small? Our sections are short, 119 words on average, and each is about one thing. A word search also copes with length: BM25 corrects for it. With an embedding model there is one more reason to cut small. The model squeezes a text into one list of numbers, and a long text about five things becomes an average of the five. So expect more from children when sections are long and mixed, and test it on your own.

**What to do with this as an engineer**

1. Measure plain sections first. They need one index and no lookup.
2. Look at the questions that fail. Is the right section found but cut off (then a parent helps), or not found at all (then it cannot)?
3. Store the parent's id in every child from the first day. It costs one field.
4. Set a limit on the words you send, and log how many you really sent.

## Go deeper

### Exercise: a window instead of a parent

Without headings there may be no natural parent. Then take the neighbours: the found child, `w` children before it and `w` after it. This is often called a **[[sentence window|sentence-window]]**, because the children are single sentences in the usual version.

The window needs an order, so the ids must count upwards. Ours do: `incident-runbook/06#01` stands between `#00` and `#02`.

<py-cell id="d1-window" title="Exercise · neighbours on both sides" uses="handbook_long,bm25,parent_child">
<script type="text/x-python" data-part="starter">
def neighbours(cid, kids, w):
    """The ids from w before to w after this child, in order. Only ids that exist in the same section."""
    pid, number = cid.split("#")
    wanted = [f"{pid}#{j:02}" for j in ____]
    return [c for c in wanted if ____]

def window(hits, kids, w):
    near = {c for cid in hits for c in neighbours(cid, kids, w)}
    texts = []
    for pid in small_to_big(hits, kids):                       # one text per section, headings once
        heading = PARENTS[pid].split("\n", 1)[0]
        bodies = [kids[c]["text"].split("\n", 1)[1] for c in sorted(near) if kids[c]["parent"] == pid]
        texts.append("\n".join([heading] + bodies))
    return texts

for size in (15, 60):
    kids = make_children(PARENTS, size)
    for w in (0, 1, 2):
        print(f"children of {size} words, {w} on each side:", report(lambda hits: window(hits, kids, w), kids, 3))
</script>
<script type="text/x-python" data-part="solution">
def neighbours(cid, kids, w):
    """The ids from w before to w after this child, in order. Only ids that exist in the same section."""
    pid, number = cid.split("#")
    wanted = [f"{pid}#{j:02}" for j in range(int(number) - w, int(number) + w + 1)]
    return [c for c in wanted if c in kids]

def window(hits, kids, w):
    near = {c for cid in hits for c in neighbours(cid, kids, w)}
    texts = []
    for pid in small_to_big(hits, kids):                       # one text per section, headings once
        heading = PARENTS[pid].split("\n", 1)[0]
        bodies = [kids[c]["text"].split("\n", 1)[1] for c in sorted(near) if kids[c]["parent"] == pid]
        texts.append("\n".join([heading] + bodies))
    return texts

for size in (15, 60):
    kids = make_children(PARENTS, size)
    for w in (0, 1, 2):
        print(f"children of {size} words, {w} on each side:", report(lambda hits: window(hits, kids, w), kids, 3))
</script>
<script type="text/x-python" data-part="check">
_k = {f"d/00#{i:02}": {} for i in range(4)}
assert neighbours("d/00#01", _k, 1) == ["d/00#00", "d/00#01", "d/00#02"], f"One on each side of #01 is #00, #01, #02. You have {neighbours('d/00#01', _k, 1)}. range stops before its end, so the end is number + w + 1."
assert neighbours("d/00#00", _k, 1) == ["d/00#00", "d/00#01"], f"Nothing stands before #00. You have {neighbours('d/00#00', _k, 1)}. Keep only ids that are in kids."
assert neighbours("d/00#03", _k, 2) == ["d/00#01", "d/00#02", "d/00#03"], f"Nothing stands after #03. You have {neighbours('d/00#03', _k, 2)}."
assert neighbours("d/00#02", _k, 0) == ["d/00#02"], "With w = 0 only the child itself is left."
</script>
<div data-hint><code>number</code> is a string such as "01". Turn it into an integer first.</div>
<div data-hint><code>range(int(number) - w, int(number) + w + 1)</code> and <code>c in kids</code></div>
</py-cell>

At 60 words, one neighbour on each side gives 13 with 286 words, close to the parents. None of our sections has more than four children, so the window is nearly the section. At 15 words, two on each side give 10 with 161 words, as good as three children of 60 words with 170.

The row for `w = 0` at 60 words shows something else: 11 of 14, where the plain children gave 10. The search is the same. The difference is only the joining. Child 1 and child 2 of a section were both found, one with the header row and one with the data row. Joined into one text, the table is whole again. So **join found neighbours in document order**, even if you do nothing else.

LlamaIndex documents this method too. For one question its page calls the window "the clear winner here". In the graded comparison further down, correctness is 4.37 of 5 against 4.22 for plain chunks. A clear win on one question was a small one on average.

### Exercise: a budget

Parents have very different lengths. Ours go from 41 to 209 words, and real ones differ far more. "The best 3" is then a promise about nothing. A limit in words, or tokens, is better: go through the parents from the best one down. If a parent fits, send it. If not, send its best child, if that fits.

<py-cell id="d2-budget" title="Exercise · the parent if it fits, else the child" uses="handbook_long,bm25,parent_child">
<script type="text/x-python" data-part="starter">
def fill(hits, kids, budget):
    out, left = [], budget
    for pid in small_to_big(hits, kids):
        best = next(cid for cid in hits if ____)               # the first hit that belongs to this parent
        for i, text in ((pid, PARENTS[pid]), (best, kids[best]["text"])):
            if ____:
                out.append(i)
                left -= words(text)
                ____                                           # one of the two is enough
    return out

kids = make_children(PARENTS, 60)
for budget in (100, 150, 200, 250, 300):
    print(f"at most {budget} words:", report(lambda hits: fill(hits, kids, budget), kids, 3))
</script>
<script type="text/x-python" data-part="solution">
def fill(hits, kids, budget):
    out, left = [], budget
    for pid in small_to_big(hits, kids):
        best = next(cid for cid in hits if kids[cid]["parent"] == pid)
        for i, text in ((pid, PARENTS[pid]), (best, kids[best]["text"])):
            if words(text) <= left:
                out.append(i)
                left -= words(text)
                break                                          # one of the two is enough
    return out

kids = make_children(PARENTS, 60)
for budget in (100, 150, 200, 250, 300):
    print(f"at most {budget} words:", report(lambda hits: fill(hits, kids, budget), kids, 3))
</script>
<script type="text/x-python" data-part="check">
_k = make_children(PARENTS, 60)
_h = ["incident-runbook/06#00", "incident-runbook/06#03", "incident-runbook/07#01"]
_g = fill(_h, _k, 1000)
assert _g == ["incident-runbook/06", "incident-runbook/07"], f"With room for everything, send both parents and no child. You have {_g}. After sending the parent, stop the inner loop with break."
_g = fill(_h, _k, 160)
assert _g == ["incident-runbook/06#00", "incident-runbook/07"], f"With 160 words the first parent (198 words) does not fit, so its best child (64) goes, and then the second parent (87) fits. You have {_g}. Compare with what is LEFT, and take the best child of THIS parent."
_g = fill(_h, _k, 120)
assert _g == ["incident-runbook/06#00", "incident-runbook/07#01"], f"With 120 words: the child of 64, then 56 are left. The second parent (87) does not fit, its best child (42) does. You have {_g}. Is the child from the right family, and do you compare with left?"
assert fill(_h, _k, 10) == [], "Nothing fits in 10 words, so nothing is sent."
assert fill(_h[:1], _k, 198) == ["incident-runbook/06"], "A parent of exactly 198 words fits in 198. Use <=."
</script>
<div data-hint>Three blanks: the parent of <code>cid</code> is <code>pid</code>; the words of the text fit in what is left; leave the inner loop.</div>
<div data-hint><code>kids[cid]["parent"] == pid</code>, <code>words(text) &lt;= left</code>, <code>break</code></div>
</py-cell>

At most 250 words: 13 of 14, and 206 words sent on average. That is fewer than the 299 of all parents, for the same 13. Read it with care. We chose 250 after seeing the row, on the same 14 questions. On new questions it may do worse, for the reason given in [Overfitting and splits](#/l/1-neural-networks/overfitting-and-splits).

### How small should a child be?

<py-cell id="d3-sizes" title="Try it · five sizes" uses="handbook_long,bm25,parent_child">
<script type="text/x-python" data-part="starter">
print("words  children   children sent    parents sent")
for size in (15, 30, 45, 60, 90):
    kids = make_children(PARENTS, size)
    small, large = report(lambda hits: hits, kids, 3), report(lambda hits: small_to_big(hits, kids), kids, 3)
    print(f"{size:5} {len(kids):9} {small[0]:7} ({small[1]:3} w) {large[0]:9} ({large[1]:3} w)")
</script>
</py-cell>

The left column rises with the size: 4, 5, 8, 10, 11. A child of 15 words rarely holds an answer. The right column goes 12, 10, 14, 13, 14, up and down. With parents the size of the child matters much less, because it no longer decides what is read. The jumps of one or two questions are too small to pick a winner.

Smaller children also mean more rows to embed and store: 147 instead of 42.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="Children of 15 words answer 4 of 14 alone and 12 with their parents. Children of 90 words answer 11 alone and 14 with their parents.">
  <text x="150" y="30" font-size="17" class="soft">alone</text><text x="270" y="30" font-size="17" class="soft">with parent</text>
  <text x="14" y="66" font-size="18">15 words</text><text x="156" y="66" font-size="19">4</text><text x="290" y="66" font-size="19">12</text>
  <text x="14" y="104" font-size="18">90 words</text><text x="152" y="104" font-size="19">11</text><text x="290" y="104" font-size="19">14</text>
  <path class="ink hl" d="M284 113 Q302 118 322 112"/>
  <text x="14" y="140" font-size="16" class="soft">of 14 questions, 3 children each</text>
</svg>
</figure>

### More than two levels

LlamaIndex merges in a loop. When enough leaves of a middle chunk were found, they become that middle chunk. When enough middle chunks of a large one are there, they become the large one, until nothing changes. Before merging, it also fills a gap: if children 1 and 3 were found, child 2 is added. A merged parent gets the average score of its children.

That average deserves a look. Suppose the best child scored 0.9 and its two siblings 0.5. The parent gets 0.63 and may drop behind a lone child with 0.7. Our version leaves the parent at the place of its best child. If you sort again after merging, or cut the list after merging, the choice matters.

### Where the parents live

| | In the vector index | In a table or document store |
|---|---|---|
| Children | text or id, embedding, `parent_id` | nothing more needed |
| Parents | nothing | id, text, source, version |

In Postgres with [pgvector](#/l/9-rag/pgvector) both are tables, and the lookup is a join. With a separate vector database it is a second call, by key.

Two copies of the truth can drift apart, so the update must handle a family as one unit. When a section changes, replace the parent and *all* its children in one transaction, or write the new family under a new version and switch over. An old child that points to a deleted parent gives an error at best. An old child that points to a *new* parent is worse: the search matches a sentence that is no longer in the text. [Keeping an index in sync](#/l/9-rag/keeping-an-index-in-sync) builds the machinery.

### The permission belongs to what you send

Suppose a page is open to all staff, except for one paragraph that only managers may read. You filter the children by permission, as in [Access control](#/l/9-rag/access-control). The search finds a public child, your code fetches the parent, and the parent contains the secret paragraph. The filter worked, and the text leaked.

So check the permission of **every text that is sent**, not of the one that was found. The simplest rule: a parent never crosses a border of permission. Cut at the border first, and make families inside it. The same goes for a window of neighbours.

### What the citation points to

The model read the section, so a [citation](#/l/9-rag/citations) naturally names the section. For the reader that is less precise than the child. Keep the ids of the found children next to the parent. Then the page can open the section and scroll to the sentence that was matched. But do not claim that the matched sentence is the source of the answer. In our locker question the answer was in a row that the search never found.

### With a reranker

A [reranker](#/l/9-rag/reranking) reads question and text together and sorts again. Which text should it read? Children are short, so it is fast, and it judges the sentence that matched. Parents show it the whole context, and cost more time per pair. A common order is: search children, rerank children, then fetch parents. Whether that is best for you is a measurement. We did not run it here.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| The same section three times in the prompt | Repeats were not removed | Print the ids that were sent |
| The answer is right and the bill has doubled | Parents far larger than you thought | Log the words sent, look at the largest 1% |
| Auto-merging never merges | Few hits, many children per parent | Count found / all for 20 questions |
| It always merges | Parents with a single child: 1 of 1 is 100% | Count parents with one child. Harmless here, since both texts are equal |
| "Parent not found" after an update | Children were kept, the parent was replaced | Look for children without a parent, every night |
| A row without its header, though both were found | Children sent one by one, not joined | Join neighbours in document order |
| Secret text in an answer | Permission checked on the child only | A test user, and a parent with mixed rights |

### Trade-offs

| Way | Good for | You pay with |
|---|---|---|
| Sections, searched directly | Short, clean sections | Long sections match badly |
| Child, then parent | Tables, exceptions, steps in order | A second store, more words |
| Auto-merging | Broad questions that hit many children | A ratio that must be tuned |
| Window | Text without headings | Starts and ends in the middle of a thought |
| The whole document | A few short documents | Words, and no focus |

Another way to give a small chunk its context is to write the context *into* it: [Contextual retrieval](#/l/9-rag/contextual-retrieval). It helps the search, while parents help the reader. The two can be combined.

### Harder exercises

1. Add gap filling to `auto_merge`: if children 1 and 3 of a section were found, add child 2 first. Does the row for 50% change?
2. In step 1, repeat the header row in every child that starts inside a table, as in [Chunking](#/l/9-rag/chunking). How many of the three gained questions do the children now answer alone?
3. Write a test that fails when any child points to a parent that does not exist, or when a child's body is not part of its parent's text.

### Interview questions

**Why would you index small chunks and return large ones?**
Matching and reading want different sizes. A small chunk is about one thing, so its score means something. The reader needs the header, the condition and the next step. On our 14 questions, parents raised the answered ones from 10 to 13, with 299 words instead of 170.

**What does it not solve?**
A miss. If no child of the right section is found, the parent stays out. And I would compare with searching the sections directly, because the gain can be small. Here it was 13 against 13, with 15% fewer words.

**How do you choose the threshold of an auto-merging retriever?**
Not alone. It depends on children per parent and on how many children I fetch. With four children per section and three hits, more than half was almost never reached. I measure answered questions and words sent for a few values, and confirm the winner on questions I did not use for choosing.

**What can go wrong in production?**
Repeated parents, very large parents, families that are half updated, and permission checks on the child instead of the parent. The last one is a leak, so I test it with a real user who may not see everything.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Which of the two is in the search index, the child or the parent? And what links them?

<div slot="answer">

The child. It carries the id of its parent. The parent is fetched by id from an ordinary table and sent to the model.

</div>
</recall-q>
<recall-q id="r2">

A section has 4 children, 2 were found, and the ratio is 0.5. Does auto-merging send the section?

<div slot="answer">

No. 2 / 4 is 0.5, and the rule is *more than* 0.5. The two children are sent as they are.

</div>
</recall-q>
<recall-q id="r3">

With whole documents as parents, 14 of 14 questions were answered. Why is that no victory?

<div slot="answer">

It took 1,449 words per question instead of 299. "Is the evidence in there?" is always yes when you send everything. Read that number only together with the words sent.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="llamaindex-auto-merging,llamaindex-sentence-window,langchain-parent-document,chroma-evaluating-chunking"></res-list>
