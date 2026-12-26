---
id: 9-rag/agentic-search
title: RAG today 1: agentic search
build: A search tool that remembers what it has shown, the loop that lets a model choose each search, and a budget that ends it with an honest answer.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["agent-loop", "token"]
widget: agentic-search
sources:
  - Anthropic, Effective context engineering for AI agents | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | 2025-09-29
  - Anthropic, How we built our multi-agent research system | https://www.anthropic.com/engineering/multi-agent-research-system | 2025-06-13
  - Anthropic, Web search tool | https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool | opened 2026-12-26
  - OpenAI, Deep research guide | https://developers.openai.com/api/docs/guides/deep-research | opened 2026-12-26
  - Anthropic, Building agents with the Claude Agent SDK | https://claude.com/blog/building-agents-with-the-claude-agent-sdk | 2025-09-29
---

The [RAG pipeline](#/l/9-rag/rag-from-scratch) you built searches once. It takes the user's words, fetches the best documents and hopes that they are enough. Some questions cannot work that way, because the words you need for the search are inside a document you have not read yet. In this lesson the search becomes a tool. The model decides what to look for, reads the result, and decides again. You build the tool, the loop and the budget, and you count what the extra rounds find and what they cost.

### What runs on this page

- **The documents** are the handbook of the invented company Brindle Lockers from earlier lessons, plus 7 short ones about lockers and depots. 32 in all, held in memory. The search is your own [BM25](#/l/9-rag/keyword-search-bm25).
- **The model is a scripted stand-in.** We wrote its searches for every question in advance. It also always recognises the answer when it reads it, because it is given the text to look for. Both are better than you can count on from a real model. No neural network runs here.
- **What we measure is the code around the model**: searches, [[tokens|token]] (characters divided by 4, an estimate), and whether the text that settles the question reached the model. Read the finds as "possible with good searches", not as "what a model scores".

## Predict

<predict-q id="p-hop" kind="choice">

A driver asks: "Until what time can I bring a returned parcel to the depot that serves Harbour Street?" One document lists which depot serves which street. Six others give the hours of the six depots. You search once, with the question itself, and take the best 3. What reaches the model?

- Everything it needs
- The hours of the right depot, but not which street it serves
- <span data-correct>Which depot serves the street, but not its hours</span>
- Neither

<div slot="reveal">

**Which depot, but not its hours.** The street list is in the best 3. It says "served from West". The six depot documents all score exactly the same for this question, because the question never says "West". It cannot: the driver does not know the depot either.

The word that would find the answer is in the first result. Only something that has read that result can search for it.

</div>
</predict-q>

## Play

You are the model. Three things to try:

1. The Harbour Street question is chosen. Search for `Harbour Street`, read what comes back, then search for the depot it names. Compare your row with **one search with the question itself**.
2. Choose **How many days of holiday do I get?** The handbook uses another word for holiday. How many searches do you need to find it?
3. Choose the question about the wifi password. The handbook has no answer. When do you stop? Then press **Let the stand-in search**.

<search-desk id="desk"></search-desk>

The player shows the stand-in's searches for the question you chose, one at a time, with what is still missing after each.

<flow-player flow="search-loop" input-from="#desk" title="Search, read, search again"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 300" role="img" aria-label="A loop: the model asks for a search, the code runs it, the model reads the result and asks: do I have everything? If not, it searches again. If yes, or if the budget is used up, it answers.">
  <text x="96" y="34" font-size="21">search</text>
  <path class="ink" d="M126 46 L126 76 M118 67 L126 78 L134 67"/>
  <text x="104" y="104" font-size="21">read</text>
  <path class="ink" d="M126 116 L126 146 M118 137 L126 148 L134 137"/>
  <text x="58" y="174" font-size="21">all I need?</text>
  <path class="ink hl" d="M56 182 Q110 189 160 181"/>
  <path class="ink" d="M178 168 C250 156 252 38 174 28 M186 21 L173 28 L184 38"/>
  <text x="236" y="104" font-size="18">no</text>
  <path class="ink" d="M110 192 L110 222 M102 213 L110 224 L118 213"/>
  <text x="126" y="214" font-size="18">yes</text>
  <text x="78" y="250" font-size="21">answer</text>
  <text x="26" y="284" font-size="17" class="soft">or the budget says: answer now</text>
</svg>
</figure>

<catch-up id="agent-loop">

In this lesson there is one tool, `search`. The loop ends when the stand-in answers, or when the budget is used up.

</catch-up>

In [[agentic search|agentic-search]] the model chooses the searches. Your code runs each one, adds the result to the conversation and calls the model again. The search engine underneath can be anything you have built: keywords, vectors, both, or [grep over files](#/l/9-rag/file-search-with-grep). What changes is who writes the query, and when.

| | Search once | Agentic search |
|---|---|---|
| Who writes the query | The user | The model |
| When | Before the model has read anything | After each result |
| How many | One | As many as the budget allows |
| Good for | A question whose words are in the answer | Several parts, other words, one fact that leads to the next |
| Calls to the model | One | One per search, and one to answer |

There are three things a second search can do that a longer list of results cannot do reliably:

- **Split.** "How serious is it, and how do I undo it?" is two searches.
- **Reword.** "holiday" finds nothing, "annual leave" does.
- **Hop.** The first result contains the word for the second search. A question like this is called a [[multi-hop question|multi-hop-question]].

<figure class="hand-note">
<svg viewBox="0 0 470 152" role="img" aria-label="Harbour Street leads to the street list, which says served from West. West leads to the depot document, which says until 14:00. The word West is not in the question.">
  <text x="12" y="40" font-size="20">Harbour Street</text>
  <path class="ink" d="M156 34 L196 34 M186 27 L198 34 L186 41"/>
  <text x="208" y="40" font-size="20">West</text>
  <path class="ink hl" d="M206 48 Q230 54 254 47"/>
  <path class="ink" d="M264 34 L304 34 M294 27 L306 34 L294 41"/>
  <text x="316" y="40" font-size="20">until 14:00</text>
  <text x="128" y="78" font-size="17" class="soft">search 1</text>
  <text x="250" y="78" font-size="17" class="soft">search 2</text>
  <text x="12" y="124" font-size="18">"West" is not in the question. it is in the first result.</text>
</svg>
</figure>

<catch-up id="token">

In this lesson: the 32 documents are about 1,750 tokens together, and one document is about 55.

</catch-up>

Now the price. For the Harbour Street question the two searches return 156 tokens.

<predict-q id="p-sent" kind="choice">

The question is 22 tokens. The model is called three times: before the first search, after it, and after the second. About how many tokens does it read over the three calls?

- 156
- 177
- <span data-correct>286</span>

<div slot="reveal">

**286.** The calls carry 22, then 87, then 177 tokens. Every call sends the whole conversation again, so the first result is paid for twice. This is the [bill of every agent loop](#/l/10-agents/the-loop~what-each-round-costs).

One search with the question reads 209 tokens, in one call, and does not have the answer.

</div>
</predict-q>

## Code along

Four steps. Replace each gap `____` and press **Run**.

Already loaded: `LIBRARY`, a dictionary from document id to text. `ASKED`, the 14 questions. `build_index` and `search` from the BM25 lesson. `tokens(text)`, the estimate. `stand_in(question, seen, used)`, which returns `{"search": "some words"}` or `{"answer": ...}`.

### Step 1: a search tool with a memory

Two searches on one subject often return the same document. The model has it in its conversation already, so sending it again costs tokens and says nothing new. Let the tool remember what it has shown.

<py-cell id="s1-tool" title="Step 1 · show each document once" uses="bm25,handbook,agentic_search">
<script type="text/x-python" data-part="starter">
def make_search(index, k=3):
    shown = []                                        # ids this tool has already returned in full

    def search_tool(query):
        lines = []
        for doc_id, score in search(query, index)[:k]:
            if ____:                                  # the model has seen this one
                lines.append(f"[{doc_id}] already shown above")
            else:
                lines.append(f"[{doc_id}] {LIBRARY[doc_id]}")
                ____                                  # remember it
        return "\n".join(lines) or f"No document holds any word of: {query}"

    search_tool.shown = shown                         # so that the loop can look at it
    return search_tool

index = build_index(LIBRARY)
tool = make_search(index)
for query in ["Harbour Street", "West depot", "driver access"]:
    print("search:", query)
    print(tool(query), "\n")
</script>
<script type="text/x-python" data-part="solution">
def make_search(index, k=3):
    shown = []                                        # ids this tool has already returned in full

    def search_tool(query):
        lines = []
        for doc_id, score in search(query, index)[:k]:
            if doc_id in shown:                       # the model has seen this one
                lines.append(f"[{doc_id}] already shown above")
            else:
                lines.append(f"[{doc_id}] {LIBRARY[doc_id]}")
                shown.append(doc_id)                  # remember it
        return "\n".join(lines) or f"No document holds any word of: {query}"

    search_tool.shown = shown                         # so that the loop can look at it
    return search_tool

index = build_index(LIBRARY)
tool = make_search(index)
for query in ["Harbour Street", "West depot", "driver access"]:
    print("search:", query)
    print(tool(query), "\n")
</script>
<script type="text/x-python" data-part="check">
_t = make_search(build_index(LIBRARY))
_a, _b = _t("Harbour Street"), _t("West depot")
assert "served from West" in _a, f"The first search should return the street list in full. Yours: {_a!r}. A new document goes to the else branch: the test is doc_id in shown."
assert _t.shown, "The tool remembers nothing. After showing a document in full, add its id: shown.append(doc_id)."
assert "[locker-list] already shown above" in _b, f"The second search finds locker-list again, and it should only be named. Yours: {_b!r}"
assert _t.shown == ["locker-list", "depot-west", "depot-east"], f"After two searches three documents were shown, each once. Yours: {_t.shown}. Add the id itself, not the text or the score."
assert make_search(build_index(LIBRARY))("Harbour Street") == _a, "A new tool must start with an empty memory. Keep shown inside make_search."
</script>
<div data-hint><code>shown</code> is a list of ids, so the test is <code>doc_id in shown</code>.</div>
<div data-hint>Remember it with <code>shown.append(doc_id)</code>, only in the branch that shows the full text.</div>
</py-cell>

Look at the last result. An empty search returns a sentence with the words that failed. The model can act on that. An empty string looks like a broken tool.

The memory belongs to one conversation. Make a new tool for each question. If two users shared one, the second would read "already shown above" about a text they never saw.

### Step 2: the loop

Ask the model. If it wants a search, run it, add the query and the result to what it has seen, and ask again.

<py-cell id="s2-loop" title="Step 2 · search, read, search again" uses="bm25,handbook,agentic_search" needs="s1-tool">
<script type="text/x-python" data-part="starter">
def search_loop(question, tool):
    seen, used, sent = "", [], 0
    while True:
        sent += tokens(____)                          # what this call to the model sends
        reply = stand_in(question, seen, used)
        if "answer" in reply:
            break
        query = reply["search"]
        used.append(query)
        seen += f"\nsearch: {query}\n" + ____         # run the search
    return {"answer": reply["answer"], "searches": used, "returned": tokens(seen), "sent": sent, "seen": seen}

index = build_index(LIBRARY)
for number in [10, 7, 12]:
    run = search_loop(ASKED[number], make_search(index))
    print(ASKED[number]["text"])
    print("   searches:", run["searches"])
    print("   ", run["answer"]["status"], "from", run["answer"]["sources"])
    print("    returned", run["returned"], " read in all", run["sent"], "\n")
</script>
<script type="text/x-python" data-part="solution">
def search_loop(question, tool):
    seen, used, sent = "", [], 0
    while True:
        sent += tokens(question["text"] + seen)       # what this call to the model sends
        reply = stand_in(question, seen, used)
        if "answer" in reply:
            break
        query = reply["search"]
        used.append(query)
        seen += f"\nsearch: {query}\n" + tool(query)  # run the search
    return {"answer": reply["answer"], "searches": used, "returned": tokens(seen), "sent": sent, "seen": seen}

index = build_index(LIBRARY)
for number in [10, 7, 12]:
    run = search_loop(ASKED[number], make_search(index))
    print(ASKED[number]["text"])
    print("   searches:", run["searches"])
    print("   ", run["answer"]["status"], "from", run["answer"]["sources"])
    print("    returned", run["returned"], " read in all", run["sent"], "\n")
</script>
<script type="text/x-python" data-part="check">
_r = search_loop(ASKED[10], make_search(build_index(LIBRARY)))
assert _r["searches"] == ["Harbour Street", "West depot"], f"The stand-in should search for the street and then for the depot. Yours: {_r['searches']}. Put the result of the tool in seen: tool(query)."
assert _r["answer"]["status"] == "answered", "The answer did not reach the model. Add what tool(query) returns, not the query alone."
assert _r["sent"] != 177, "You counted only the last call. Every call sends everything again, so use sent += ... inside the loop."
assert _r["sent"] == 286, f"Over three calls the model reads 22 + 87 + 177 = 286 tokens. Yours says {_r['sent']}. Each call sends the question and everything seen so far: question[\"text\"] + seen."
</script>
<div data-hint>The model has no memory of its own. Each call sends the question and everything in <code>seen</code>.</div>
<div data-hint>The two gaps are <code>question["text"] + seen</code> and <code>tool(query)</code>.</div>
</py-cell>

The wifi question ends after four searches with "not found". That is a good ending, and here it comes free, because our script holds four searches and no more. A real model has no such list. That is the next step.

### Step 3: the budget

A [[search budget|search-budget]] is a number of searches after which your code stops asking what the model wants. The model still gets one last call, to answer from what it has. Two things must be visible in that answer: that the budget ended it, and which parts are missing.

`answer_from(question, seen)` gives the stand-in's answer, with the parts it found and the parts it did not.

<py-cell id="s3-budget" title="Step 3 · stop, and say why" uses="bm25,handbook,agentic_search" needs="s1-tool">
<script type="text/x-python" data-part="starter">
def agentic_search(question, tool, max_searches=6, model=stand_in):
    seen, used, sent, why = "", [], 0, "the model answered"
    while True:
        sent += tokens(question["text"] + seen)
        if ____:                                      # no searches left: this call must answer
            answer = ____                             # from what it has seen
            why = "the search budget was used up"
            break
        reply = model(question, seen, used)
        if "answer" in reply:
            answer = reply["answer"]
            break
        used.append(reply["search"])
        seen += f"\nsearch: {reply['search']}\n{tool(reply['search'])}"
    return {"answer": answer, "why": why, "searches": used, "returned": tokens(seen), "sent": sent, "seen": seen}

index = build_index(LIBRARY)
laptop = ASKED[6]
print(laptop["text"], "\n")
for budget in [1, 2, 3]:
    run = agentic_search(laptop, make_search(index), max_searches=budget)
    print(f"budget {budget}: {run['answer']['status']}, because {run['why']}")
    print("   missing:", run["answer"]["missing"], "  read in all:", run["sent"])
</script>
<script type="text/x-python" data-part="solution">
def agentic_search(question, tool, max_searches=6, model=stand_in):
    seen, used, sent, why = "", [], 0, "the model answered"
    while True:
        sent += tokens(question["text"] + seen)
        if len(used) >= max_searches:                 # no searches left: this call must answer
            answer = answer_from(question, seen)      # from what it has seen
            why = "the search budget was used up"
            break
        reply = model(question, seen, used)
        if "answer" in reply:
            answer = reply["answer"]
            break
        used.append(reply["search"])
        seen += f"\nsearch: {reply['search']}\n{tool(reply['search'])}"
    return {"answer": answer, "why": why, "searches": used, "returned": tokens(seen), "sent": sent, "seen": seen}

index = build_index(LIBRARY)
laptop = ASKED[6]
print(laptop["text"], "\n")
for budget in [1, 2, 3]:
    run = agentic_search(laptop, make_search(index), max_searches=budget)
    print(f"budget {budget}: {run['answer']['status']}, because {run['why']}")
    print("   missing:", run["answer"]["missing"], "  read in all:", run["sent"])
</script>
<script type="text/x-python" data-part="check">
_ix = build_index(LIBRARY)
_two = agentic_search(ASKED[6], make_search(_ix), max_searches=2)
assert len(_two["searches"]) == 2, f"With a budget of 2 there should be 2 searches. Yours made {len(_two['searches'])}. Compare the number of searches made with the budget: len(used) >= max_searches."
assert isinstance(_two["answer"], dict) and "missing" in _two["answer"], "The last call still has to answer. Use answer_from(question, seen)."
assert _two["answer"]["found"] == ["how to block a courier"], f"Two searches found one of the two parts. An answer from everything seen says so. Yours found: {_two['answer']['found']}. Pass seen, not an empty text."
assert _two["why"] == "the search budget was used up", "Keep the reason. Without it nobody can tell a full answer from a cut one."
assert agentic_search(ASKED[6], make_search(_ix), max_searches=0)["searches"] == [], "A budget of 0 means no search at all."
</script>
<div data-hint><code>used</code> holds one entry per search, so <code>len(used)</code> is the number made.</div>
<div data-hint>The gaps are <code>len(used) >= max_searches</code> and <code>answer_from(question, seen)</code>.</div>
</py-cell>

Budget 2 is the interesting line. The answer is half right, and it says which half. A loop that returned only the text would give the user the part about the courier and let them believe that was all.

With a budget of 3 the last search and the budget run out together. The reason says "used up" although nothing is missing. So look at both fields, and alarm on the missing parts.

### Step 4: is it worth it?

Count complete answers over the 12 questions that have one. Partly answered does not count.

<py-cell id="s4-board" title="Step 4 · one search against the loop" uses="bm25,handbook,agentic_search" needs="s1-tool,s3-budget">
<script type="text/x-python" data-part="starter">
def scoreboard(run):
    """run is a function: question -> result. Counts complete answers per kind of question, and the totals."""
    rows, totals = {}, {"searches": 0, "returned": 0, "sent": 0}
    for question in ASKED:
        if question["kind"] == "none":                # these two have no answer to find
            continue
        result = run(question)
        row = rows.setdefault(question["kind"], [0, 0])
        row[0] += ____                                # True when every part was found
        row[1] += 1
        totals["searches"] += len(result["searches"])
        totals["returned"] += result["returned"]
        totals["sent"] += ____                        # tokens the model read
    return rows, totals

index = build_index(LIBRARY)
for label, run in [("one search, best 3 ", lambda q: one_search(q, index, 3)),
                   ("one search, best 10", lambda q: one_search(q, index, 10)),
                   ("loop, best 3       ", lambda q: agentic_search(q, make_search(index, 3)))]:
    rows, totals = scoreboard(run)
    print(label, "  ".join(f"{kind} {a}/{b}" for kind, (a, b) in rows.items()), " ", totals)
</script>
<script type="text/x-python" data-part="solution">
def scoreboard(run):
    """run is a function: question -> result. Counts complete answers per kind of question, and the totals."""
    rows, totals = {}, {"searches": 0, "returned": 0, "sent": 0}
    for question in ASKED:
        if question["kind"] == "none":                # these two have no answer to find
            continue
        result = run(question)
        row = rows.setdefault(question["kind"], [0, 0])
        row[0] += result["answer"]["status"] == "answered"     # True when every part was found
        row[1] += 1
        totals["searches"] += len(result["searches"])
        totals["returned"] += result["returned"]
        totals["sent"] += result["sent"]              # tokens the model read
    return rows, totals

index = build_index(LIBRARY)
for label, run in [("one search, best 3 ", lambda q: one_search(q, index, 3)),
                   ("one search, best 10", lambda q: one_search(q, index, 10)),
                   ("loop, best 3       ", lambda q: agentic_search(q, make_search(index, 3)))]:
    rows, totals = scoreboard(run)
    print(label, "  ".join(f"{kind} {a}/{b}" for kind, (a, b) in rows.items()), " ", totals)
</script>
<script type="text/x-python" data-part="check">
_ix = build_index(LIBRARY)
_one, _t1 = scoreboard(lambda q: one_search(q, _ix, 3))
assert _one["hop"] == [0, 2], f"One search finds only the first half of the two hop questions, and half an answer does not count. Yours: {_one['hop']}. Test for the status \"answered\"."
assert _one == {"one": [3, 3], "two": [2, 4], "words": [3, 3], "hop": [0, 2]}, f"One search should answer 3, 2, 3 and 0. Yours: {_one}. Compare result[\"answer\"][\"status\"] with \"answered\"."
_loop, _t2 = scoreboard(lambda q: agentic_search(q, make_search(_ix, 3)))
assert _t2["sent"] != _t2["returned"], "You added what the tool returned. What the model read is result[\"sent\"]."
assert _t2 == {"searches": 21, "returned": 3063, "sent": 4840}, f"The loop makes 21 searches and the model reads 4,840 tokens. Yours: {_t2}"
</script>
<div data-hint>The status is in <code>result["answer"]["status"]</code>. It can be "answered", "partly answered" or "not found".</div>
<div data-hint>A comparison is True or False, and Python adds them as 1 and 0.</div>
</py-cell>

| Twelve questions | One search, best 3 | One search, best 10 | Loop, best 3 |
|---|---|---|---|
| One fact (3) | 3 | 3 | 3 |
| Two parts (4) | 2 | 4 | 4 |
| Other words than the handbook (3) | 3 | 3 | 3 |
| One fact leads to the next (2) | 0 | 1 | 2 |
| Tokens the model reads, all calls | 2,469 | 7,253 | 4,840 |
| Calls to the model | 12 | 12 | 33 |

Three readings, each worth having:

- **For a single fact the loop gains nothing.** One search was enough, and the loop needs a second call.
- **The gain is in questions with parts, and those with a hop.** Ten documents also cover most parts, at a higher price in tokens. They cover one of the two hops, by luck.
- **The loop costs time.** 33 calls, one after the other, against 12.

The third row surprises: one search did well on "other words". The long question happened to share some word with the right document. In the stand-in's short queries that luck is gone, and it needs a second try twice. **These are 12 questions of ours and a script with perfect judgement.** The table shows how the costs arise. It does not tell you how much a model would gain on your data.

## Break it

<break-it id="b1">

**Experiment 1: a bigger k instead of a second search.** Your team does not want a loop. "Just fetch more documents." For the Harbour Street question, raise k until one search brings the full answer. There are 32 documents.

<predict-q id="b1-p" kind="number" answer="13">

How large must k be? One hint: seven documents score higher than the depot documents, and the six depots all score the same and are listed by name.

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · raise k" uses="bm25,handbook,agentic_search">
<script type="text/x-python" data-part="starter">
index = build_index(LIBRARY)
harbour = ASKED[10]
for rank, (doc_id, score) in enumerate(search(harbour["text"], index)[:14], 1):
    print(f"{rank:3} {score:5.2f}  {doc_id}")

for k in [3, 10, 12, 13]:
    run = one_search(harbour, index, k)
    print(f"one search, best {k:2}: {run['answer']['status']:15} reads {run['sent']} tokens")
run = agentic_search(harbour, make_search(index, 3))
print(f"loop, best 3:       {run['answer']['status']:15} reads {run['sent']} tokens, searches {run['searches']}")
</script>
</py-cell>

<div slot="why">

**13.** West is the last of six equal depots, so the k you need depends on the alphabet. A question about the East depot would have worked with 8. A company with 300 depots would need hundreds.

At 13 the model reads 701 tokens, more than twice what the loop read, and gets the hours of all six depots. The right line is there with five wrong ones that look just like it. We did not test what a model does with that.

So a larger k can hide the problem on small data. It does not remove it: **the search does not know the word "West", and no k teaches it.** For questions with two parts and no hop, a larger k is a fair answer, and a cheap one to try first.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a model that will not give up.** The handbook has no wifi password. The second stand-in, `restless`, tries another wording each time: "wifi password", "wireless password", "internet password" and so on, 40 in all. You have the guard from [stopping safely](#/l/10-agents/stopping-safely) that stops a loop when the same request comes back.

<predict-q id="b2-p" kind="choice">

There is no budget on searches. After how many searches does the guard against repeated requests stop it?

- After 2
- After about 10, when it runs out of ideas
- <span data-correct>Never</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · forty wordings" uses="bm25,handbook,agentic_search">
<script type="text/x-python" data-part="starter">
index = build_index(LIBRARY)
wifi = ASKED[12]
for budget in [1000, 6]:
    tool = make_search(index)
    run = agentic_search(wifi, tool, max_searches=budget, model=restless)
    repeats = len(run["searches"]) - len(set(run["searches"]))
    print(f"budget {budget}: {len(run['searches'])} searches, {repeats} repeated, {len(tool.shown)} documents shown")
    print(f"   returned {run['returned']} tokens, read in all {run['sent']}, {run['answer']['status']}")
print(run["searches"])
</script>
</py-cell>

<div slot="why">

**Never.** All 40 requests are different, so a guard that compares requests has nothing to compare. The searches return 1,237 tokens. The model reads 31,866, because every round sends all earlier rounds again. The answer is the same as after the first search: not found.

A budget of 6 stops it at 770 tokens. It does not need to understand why the model is stuck, and that is its strength.

Our stand-in is stubborn by design. That real models can behave this way is reported by Anthropic: early versions of their research agents went on "scouring the web endlessly for nonexistent sources". "Go deeper" shows a finer stop, which looks at what the searches bring instead of how they are worded.

</div>
</break-it>

## In real models

What we expect to last:

- **A search is a tool like any other.** The model writes the query, your code runs it, and the result is text in the conversation.
- **The second query can use what the first one found.** That is the one thing a single search cannot do, however good its index.
- **More rounds cost tokens and waiting.** Easy questions should not pay for them.
- **Every loop needs a stop that does not depend on the model**, and an answer that says what is missing.

<right-now checked="2026-12-26">

**The same budget, in two products.** <claim-tag kind="documented"></claim-tag>

| | What the documentation says, read on 26 December 2026 |
|---|---|
| **Anthropic, web search tool** | "Claude determines when to search based on the prompt." The option `max_uses` "limits the number of searches in a single turn". After that a search returns the error `max_uses_exceeded`. "Failed searches count against the limit." |
| **How many** | "Single-fact queries typically use 1–3 searches; comparative or multientity research can use 10 or more." |
| **Price** | $10 per 1,000 searches, plus the tokens. "Search results count as input tokens, both while Claude keeps searching within a turn and in later conversation turns" |
| **OpenAI, deep research** | `max_tool_calls` limits the tool calls in one response, and "All built-in tools share the limit". For a task over several responses, "track the remaining calls in your application" |

**What Anthropic writes about when to use it.** Its post on context engineering (September 2025) calls the approach "just in time": keep light references and fetch what is needed. It names the price too: "runtime exploration is slower than retrieving pre-computed data", and without guidance an agent can waste its window on "dead-ends". It suggests that the most effective agents might mix the two, "retrieving some data up front for speed" and searching on from there.

**How many searches to ask for.** In its research system, Anthropic put rules for the effort in the prompt: "Simple fact-finding requires just 1 agent with 3-10 tool calls". It also found that agents often "default to overly long, specific queries that return few results", and told them to start wide and then narrow down. These are the company's own findings, from June 2025.

Sources: [Claude: web search tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool) · [OpenAI: deep research](https://developers.openai.com/api/docs/guides/deep-research) · [Anthropic: context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) · [Anthropic: multi-agent research](https://www.anthropic.com/engineering/multi-agent-research-system)

</right-now>

### Would you split the search among helpers?

Anthropic's research system goes one step further: several agents search at once, each with a window of its own. Decide what you would measure before you open the card.

<wild-card id="anthropic-research-subagents" ask></wild-card>

**What to do with this as an engineer**

1. Log the question, every query, the ids returned and the reason for stopping. Without the queries you cannot tell a bad search from a bad index.
2. Sort 30 real questions into one fact, several parts, other words, and hop. If nearly all are one fact, keep the pipeline.
3. Do the first search with the user's question before the model's first call. Easy questions then cost one call.
4. Set the budget from your own logs. Look at how many searches the good answers needed, and go a little above.
5. Show the user what was not found.

<figure class="hand-note">
<svg viewBox="0 0 470 176" role="img" aria-label="Choosing: one fact, search once. Several parts, search once with a larger k or a loop. One fact leads to the next, a loop. No answer exists, only the budget stops it.">
  <text x="12" y="36" font-size="19">one fact</text>
  <path class="ink" d="M196 30 L228 30 M219 23 L230 30 L219 37"/>
  <text x="242" y="36" font-size="19">search once</text>
  <text x="12" y="74" font-size="19">several parts</text>
  <path class="ink" d="M196 68 L228 68 M219 61 L230 68 L219 75"/>
  <text x="242" y="74" font-size="19">larger k, or a loop</text>
  <text x="12" y="112" font-size="19">fact leads to fact</text>
  <path class="ink" d="M196 106 L228 106 M219 99 L230 106 L219 113"/>
  <text x="242" y="112" font-size="19">a loop</text>
  <path class="ink hl" d="M240 120 Q268 126 298 119"/>
  <text x="12" y="150" font-size="19">no answer at all</text>
  <path class="ink" d="M196 144 L228 144 M219 137 L230 144 L219 151"/>
  <text x="242" y="150" font-size="19">the budget ends it</text>
</svg>
</figure>

## Go deeper

### What the model needs to be told

The stand-in knows how to search because we wrote its script. A real model learns about your search from two texts: the tool's [name and description](#/l/10-agents/tool-design-names-and-descriptions), and the system prompt. Here is a starting point. We did not run it with a model.

```json
{
  "name": "search_handbook",
  "description": "Finds handbook documents by keyword. Returns the 3 best in full, with their ids. It matches words, not meaning: use 1 to 4 words that the document itself would use. If nothing fits, try another word for the same thing. For a question with several parts, search for each part.",
  "input_schema": {
    "type": "object",
    "properties": {"query": {"type": "string", "description": "1 to 4 words, for example: refund limit"}},
    "required": ["query"]
  }
}
```

The description says what kind of search is underneath. A model that expects a semantic search writes full sentences, and BM25 then scores every common word in them.

Tell it the budget too, with a line such as `3 searches left` after each result. The model can then spend the last search on what is missing.

### Several searches in one reply

When the parts do not depend on each other, the model can ask for all searches at once: [[parallel tool calls|parallel-tool-calls]]. The results come back together, and the conversation is sent again once instead of once per search.

We ran our four two-part questions both ways. Together, every scripted query is sent before anything is read, so it makes one search more (10 against 9): it cannot know that the first wording was enough. It still reads less, 1,614 tokens against 2,270, and needs 8 calls instead of 13. The user waits for two replies, not three or four.

It cannot do a hop. The second query needs a word from the first result, and nobody has read that yet. So the good shape is a mix: wide and together first, then one by one where a result opens a new question.

### Exercise: a round with a budget

If one reply can hold five searches, the budget has to work inside a round. Some of the five run and some do not. The model still needs a result for each one, as in [the loop](#/l/10-agents/the-loop). Write the function that answers a whole round. A query that was asked before is not run again and costs nothing.

<py-cell id="d1-round" title="Exercise · every request gets a result" uses="bm25,handbook,agentic_search">
<script type="text/x-python" data-part="starter">
def run_round(queries, tool, used, budget):
    """One result per query, in the same order. `used` lists the searches made so far and grows here."""
    results = []
    for query in queries:
        if ____:                                      # these words were asked before
            results.append(f"Already asked: {query}. The result is above.")
        elif ____:                                    # nothing left to spend
            results.append(f"Not run: {query}. The search budget is used up. Answer from what you have.")
        else:
            ____                                      # this one counts
            results.append(tool(query))
    return results

tool, used = make_search(build_index(LIBRARY), k=1), ["Harbour Street"]
for result in run_round(["West depot", "Harbour Street", "opening hours", "Hill depot"], tool, used, budget=3):
    print(result)
print(used)
</script>
<script type="text/x-python" data-part="solution">
def run_round(queries, tool, used, budget):
    """One result per query, in the same order. `used` lists the searches made so far and grows here."""
    results = []
    for query in queries:
        if query in used:                             # these words were asked before
            results.append(f"Already asked: {query}. The result is above.")
        elif len(used) >= budget:                     # nothing left to spend
            results.append(f"Not run: {query}. The search budget is used up. Answer from what you have.")
        else:
            used.append(query)                        # this one counts
            results.append(tool(query))
    return results

tool, used = make_search(build_index(LIBRARY), k=1), ["Harbour Street"]
for result in run_round(["West depot", "Harbour Street", "opening hours", "Hill depot"], tool, used, budget=3):
    print(result)
print(used)
</script>
<script type="text/x-python" data-part="check">
_ran = []
def _tool(q):
    _ran.append(q)
    return "R:" + q
_u = ["a"]
_r = run_round(["b", "a", "c", "d", "b"], _tool, _u, 3)
assert len(_r) == 5, f"Five requests need five results. Yours: {len(_r)}."
assert _ran == ["b", "c"], f"Only b and c may run. Yours ran {_ran}. Check len(used) >= budget inside the loop."
assert _u == ["a", "b", "c"], f"used should grow with used.append(query). Yours: {_u}."
assert _r[1].startswith("Already asked") and _r[4].startswith("Already asked"), f"Repeats are told so, even with no budget left. Yours: {_r[1]!r} and {_r[4]!r}."
assert _r[3].startswith("Not run"), f"d comes after the budget is used up. Yours: {_r[3]!r}"
assert run_round(["n"], _tool, ["x", "y", "z"], 3)[0].startswith("Not run"), "Earlier rounds count too. Compare the budget with len(used)."
</script>
<div data-hint><code>used</code> is the only state: test <code>query in used</code>, then its length.</div>
</py-cell>

The usual mistake is to check the budget once, before the round. Then a model with one search left can ask for ten and get them. Anthropic's web search tool goes the same way as your function: it returns an error as the result of the search that went over, and the request itself does not fail.

### Stop when nothing new comes

The restless stand-in wrote new words each time and got the same few documents, or none. Your tool knows this: `tool.shown` stops growing. Call a search **dry** when it brings no new document. Count the dry searches in a row, and stop after `patience` of them. The count is one line after each search:

```python
dry = 0 if len(tool.shown) > before else dry + 1    # before = len(tool.shown) ahead of the search
```

The supplied loop does this when you pass `stop_when_dry`.

<py-cell id="d2-dry" title="How much patience?" uses="bm25,handbook,agentic_search">
<script type="text/x-python" data-part="starter">
index = build_index(LIBRARY)
for patience in [1, 2, 3, 50]:
    stuck = agentic_search(ASKED[12], make_search(index), max_searches=50, model=restless, stop_when_dry=patience)
    rows, _ = tally(lambda q: agentic_search(q, make_search(index), stop_when_dry=patience))
    print(f"patience {patience:2}: restless stops after {len(stuck['searches']):2} searches, reads {stuck['sent']:6}.",
          "Complete answers:", sum(a for a, _ in rows.values()), "of 12")
</script>
</py-cell>

Patience 1 stops the restless one at once, and it also loses a good answer. The laptop question (the fired driver) needs a reword: its first search, "driver access", is dry, and only the second wording finds the document. Patience 2 loses none of our 12. On your data the number may differ, so measure it on your own questions.

This stop has a blind spot. Vague searches in a large library always bring something new, and nothing useful. The counter stays at 0. So keep the plain budget as well: this one saves money on common cases, and that one is the limit.

### Small results, many rounds

If the model can always search again, a single search can return less. Compare k with the loop and without it.

With k = 1 the loop still completes all 12 and reads 2,498 tokens, about half of what it reads with k = 3. One search with k = 1 completes 3.

Do not copy the 1. Our scripted queries put the right document first nearly every time, and real queries are worse. What carries over is that a loop can make up for a small k with the next search. When documents are long, return ids and a line each, and add a `read` tool, as in [file search](#/l/9-rag/file-search-with-grep).

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| A loop in place of one search | Parts, rewordings, hops | A call per round, waiting, answers that vary |
| First search before the model's first call | Easy questions stay cheap | A wasted search if the question's words are bad |
| [[Prompt caching|prompt-caching]] for the repeated part | Cheaper rounds. See [prompt caching](#/l/8-building/prompt-and-semantic-caching) | Nothing earlier in the conversation may change |
| "already shown above" | 152 tokens of 4,993 on our 12 questions, about 3% | A wrong claim, if older results were [removed from the window](#/l/10-agents/compaction-build-it) |
| Helpers with windows of their own | Long results stay out of the main window. See [subagents](#/l/10-agents/subagents) | More tokens in total |
| [Query rewriting](#/l/9-rag/query-rewriting) without a loop | Splits and rewords in one extra call | No hops |

### How to test it

For a loop, count [recall@k](#/l/9-rag/retrieval-metrics) over every document shown in the whole run. Add searches per question, the reason for stopping, and tokens read.

Test the model's two decisions apart. **Is the query good?** Look at what the logged queries return. **Is the stop right?** Check whether everything needed was there when a run ended. A real model varies, so run each question several times.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Answers half of a question, sounds complete | The budget ended it and the code dropped the reason | Compare `why` and the missing parts with the text shown |
| It never searches | The model answers from what it learned in training | Count runs with 0 searches. Run the first search yourself |
| Refers to a text it never saw | One tool memory shared by two conversations, or old results removed | Create the tool per conversation. Reset it when you compact |
| It trusts the first page it finds | Nothing asks it to compare | Ask for the ids it used, and [check them](#/l/9-rag/citations) |

One more, not a bug in the search: what a search returns is input from outside, and can contain instructions. With one search an attacker's text reaches the answer. In a loop it reaches the next query as well.

### Interview questions

**When would you not use agentic search?**
When most questions need one fact, when the answer must arrive quickly, or when the extra calls cost more than the misses. If real questions have parts but no hops, a larger k or one call that writes several queries may be enough, and is easier to test.
## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="split, reword, hop">

Name three things a second search can do. Which of them can a single search not do, however large k is chosen in practice, and why?

<div slot="answer">

Split a question into parts, reword it, and hop from one fact to the next. The hop is the hard one: the word for the second search is in the first result, so the question's own words cannot rank the right document above others like it.

</div>
</recall-q>
<recall-q id="r2">

The searches returned 156 tokens and the model read 286. Explain the difference.

<div slot="answer">

There were three calls: 22, 87 and 177 tokens. Each sends the question and all earlier results again, so the first result was read twice and the question three times.

</div>
</recall-q>
<recall-q id="r3">

A model rewords a search for something that is not there. Why does a guard against repeated requests miss it, and what two stops catch it?

<div slot="answer">

No two requests are the same. A hard budget on searches catches it always. A counter of searches in a row without a new document catches it earlier, but not when vague searches keep bringing new, useless documents.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-effective-context-engineering,anthropic-multi-agent-research-system,anthropic-web-search-tool,openai-deep-research-guide,anthropic-agent-sdk-post"></res-list>
