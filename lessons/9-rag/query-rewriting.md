---
id: 9-rag/query-rewriting
title: Better RAG 3: query rewriting
build: Let a small model reword, answer or split a question before the search, and count on held-out questions how often each way helps and how often it hurts.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["cosine-similarity"]
widget: query-rewriting
sources:
  - Gao et al., Precise Zero-Shot Dense Retrieval without Relevance Labels (HyDE) | https://arxiv.org/abs/2212.10496 | 2022-12-20
  - Weller et al., When do Generative Query and Document Expansions Fail? | https://arxiv.org/abs/2309.08541 | 2023-09-15, revised 2024-02-26
  - Rackauckas, RAG-Fusion | https://arxiv.org/abs/2402.03367 | 2024-01-31, revised 2024-02-21
  - Microsoft Learn, Rewrite queries with semantic ranker | https://learn.microsoft.com/en-us/azure/search/semantic-how-to-query-rewrite | updated 2026-11-17
  - Press et al., Measuring and Narrowing the Compositionality Gap (self-ask) | https://arxiv.org/abs/2210.03350 | 2022-10-07, revised 2023-10-17
---

"The driver put it in the wrong box, I can see it on the picture." The handbook has a page for this. It says *locker*, *parcel* and *photo*, and embeddings put it at place 34. [Reranking](#/l/9-rag/reranking) could not save it, because it was too far down to be read.

So change the question. Let a language model rewrite it before the search. In this lesson you build the three usual ways, and find out when each one makes the search worse.

### What runs on this page

- **The same library and questions** as in the reranking lesson: 82 pieces of an invented handbook, 32 questions for practice and 32 held out.
- **The rewrites are recorded.** SmolLM2 1.7B Instruct, a small open model, wrote them on a server. You see its replies unedited, and some are odd. A larger model would write better ones. We did not test one.
- **The rules were fixed first.** We changed the prompts once, after the practice questions. Then the held-out questions ran once.
- The similarities of every rewrite with every piece are recorded too. The parsing, joining and scoring is your code.

## Predict

<predict-q id="p-lie" kind="choice">

"Which depot serves University?" The right piece is at place 7. Now a model that has never seen the handbook makes up an answer: "The University Depot serves the campus area and is located at 123 Main Street…" There is no such depot. You search with this invented text **instead of** the question. Where is the right piece?

- Further down: the text is false
- About the same place
- <span data-correct>At place 1</span>

<div slot="reveal">

**At place 1.** The search does not check facts. It looks for texts that are close to yours, and a made-up handbook passage about a depot and the University is closer to the real one than the short question was. It does not always go this well. On the held-out questions, this trick hurt as often as it helped.

</div>
</predict-q>

## Play

Pick a question and a way to rewrite it. You see what the model wrote, where each search finds the facts, and the first five before and after.

1. Start with the driver and the wrong box. Which of the rewordings find the page?
2. Switch to HyDE. How much of the passage would you believe?
3. Pick "My kid has a fever…" with multi-query. What got lost?
4. Pick "30 lockers are offline, whom do I call?". Which word is missing from every rewording?
5. Look at the board at the bottom. Which way would you ship?

<rewrite-lab id="rw"></rewrite-lab>

<flow-player flow="rewrite-steps" input-from="#rw" title="From one question to one list"></flow-player>

## The idea

People ask in their own words. The library answers in its own. [[Query rewriting|query-rewriting]] puts a model call in between, and that model writes what is really searched. There are three common ways:

| Way | The model writes | You search | You hope that |
|---|---|---|---|
| [[Multi-query|multi-query]] | 3 other wordings | the question and each wording, then join the lists | one of them uses the library's words |
| [[HyDE|hyde]] | a made-up answer | the answer instead of the question | an answer looks like an answer |
| [[Decomposition|query-decomposition]] | one question per part | each part, then join the lists | each part finds its own piece |

HyDE stands for *hypothetical document embeddings*. The made-up passage is used for the search and then thrown away. The user never sees it, and it never goes into the prompt as a source.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="One question becomes other wordings, a made-up answer, or its parts. Each is searched, and the lists are joined. Whatever the rewrite leaves out, the search cannot use.">
  <text x="12" y="100" font-size="21">question</text>
  <path class="ink" d="M96 90 L136 44 M124 48 L137 42 L134 56"/>
  <path class="ink" d="M98 94 L136 94 M126 87 L138 94 L126 101"/>
  <path class="ink" d="M96 100 L136 142 M124 138 L137 144 L134 130"/>
  <text x="146" y="48" font-size="19">3 wordings</text>
  <text x="146" y="101" font-size="19">made-up answer</text>
  <text x="146" y="150" font-size="19">its parts</text>
  <path class="ink" d="M278 94 L312 94 M302 87 L314 94 L302 101"/>
  <text x="322" y="101" font-size="19">search, join</text>
  <text x="12" y="182" font-size="18" class="soft">what the rewrite loses, the search never sees</text>
  <path class="ink hl" d="M10 188 Q170 192 344 187"/>
</svg>
</figure>

It is like asking a colleague to phrase a ticket for another team. They may know the right word. They may also leave out the one detail that mattered, and you would not notice from the ticket.

<predict-q id="p-calls" kind="number" answer="4">

Multi-query with 3 rewordings. How many searches run for one question, if you keep the original question too?

<div slot="reveal">

**4**, plus one call to a language model before any of them can start. The searches are cheap. The model call is not: in our recording it took seconds.

</div>
</predict-q>

## Code along

Already loaded: `reply_to(way, question)` returns the recorded reply. `queries(way, question)` cuts it into searches: one per line, without numbers and bullets. `by_near(text)` ranks all pieces by the similarity of their embeddings. `place(ranking, q)` is the position of the right piece.

### Step 1: multi-query

Search with the question and with every wording. Join the lists with [[reciprocal rank fusion|reciprocal-rank-fusion]], as in [hybrid search](#/l/9-rag/hybrid-search): `fuse(list_of_rankings)`. A rewording that repeats the question or another line exactly is dropped before the search, because the same list twice would count double.

<py-cell id="s1-multi" title="Step 1 · several wordings, one list" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rewrites,rewrite_replies,query_ways">
<script type="text/x-python" data-part="setup">
del multi_query                 # yours to write
Q = {q["id"]: q for q in ASKS}
</script>
<script type="text/x-python" data-part="starter">
def multi_query(question):
    searches = dict.fromkeys([____, *queries("multi", question)])     # dict.fromkeys drops repeats
    return fuse([____ for text in searches])

box = Q["he4"]
print(f"{place(by_near(box['text']), box):3}  {box['text']}")
for text in queries("multi", box["text"]):
    print(f"{place(by_near(text), box):3}  {text}")
print(f"{place(multi_query(box['text']), box):3}  all joined")
</script>
<script type="text/x-python" data-part="solution">
def multi_query(question):
    searches = dict.fromkeys([question, *queries("multi", question)])     # dict.fromkeys drops repeats
    return fuse([by_near(text) for text in searches])

box = Q["he4"]
print(f"{place(by_near(box['text']), box):3}  {box['text']}")
for text in queries("multi", box["text"]):
    print(f"{place(by_near(text), box):3}  {text}")
print(f"{place(multi_query(box['text']), box):3}  all joined")
</script>
<script type="text/x-python" data-part="check">
_near, _queries, _seen = by_near, queries, []
try:
    by_near = lambda text: _seen.append(text) or ["x", "y"]
    queries = lambda way, question, run=None: ["other words", "other words"]
    multi_query("the question")
finally:
    by_near, queries = _near, _queries
assert "other words" in _seen, "The rewordings were never searched. Inside fuse, search each text: by_near(text)."
assert "the question" in _seen, "Keep the original question among the searches. It is the only wording that you know is right."
assert len(_seen) == 2, f"The same text was searched twice: {_seen}. A repeated list would count double in fuse."
assert place(multi_query(Q["he4"]["text"]), Q["he4"]) == 3, "The right piece should be at place 3 after joining."
</script>
<div data-hint>The first search is the question itself, unchanged.</div>
<div data-hint>One ranking per text: <code>by_near(text)</code>.</div>
</py-cell>

From place 34 to place 3. "What happened to the package?" is a poor rewording, since the driver and the wrong box are gone. But it says *package*, and it finds the page first.

### Step 2: HyDE

Now search with the made-up passage. The second function keeps the question as well: it averages the two embeddings. You don't need the vectors for that. All of them have length 1, so ordering by similarity with the average is the same as ordering by the **sum of the two similarities**.

<catch-up id="cosine-similarity">

In this lesson: `near(text)` returns the cosine similarity of one text with every piece, as `{id: number}`.

</catch-up>

<py-cell id="s2-hyde" title="Step 2 · search with a made-up answer" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rewrites,rewrite_replies,query_ways">
<script type="text/x-python" data-part="setup">
del hyde, hyde_and_question     # yours to write
Q = {q["id"]: q for q in ASKS}
</script>
<script type="text/x-python" data-part="starter">
def hyde(question):
    passage = reply_to("hyde", question)
    return best_first(near(____))

def hyde_and_question(question):
    a, b = near(question), near(reply_to("hyde", question))
    return best_first({i: ____ for i in a})

for name in ("hc5", "he1"):
    q = Q[name]
    print(q["text"], "\n  made up:", reply_to("hyde", q["text"]))
    print("  place as asked", place(as_asked(q["text"]), q), "  HyDE", place(hyde(q["text"]), q),
          "  both", place(hyde_and_question(q["text"]), q), "\n")
</script>
<script type="text/x-python" data-part="solution">
def hyde(question):
    passage = reply_to("hyde", question)
    return best_first(near(passage))

def hyde_and_question(question):
    a, b = near(question), near(reply_to("hyde", question))
    return best_first({i: a[i] + b[i] for i in a})

for name in ("hc5", "he1"):
    q = Q[name]
    print(q["text"], "\n  made up:", reply_to("hyde", q["text"]))
    print("  place as asked", place(as_asked(q["text"]), q), "  HyDE", place(hyde(q["text"]), q),
          "  both", place(hyde_and_question(q["text"]), q), "\n")
</script>
<script type="text/x-python" data-part="check">
_q = Q["hc5"]
_h, _b = place(hyde(_q["text"]), _q), place(hyde_and_question(_q["text"]), _q)
assert _h != 7, "Place 7 is where the question itself finds the piece. HyDE searches with the passage: near(passage)."
assert _h == 1, f"HyDE should find the University at place 1. Yours: {_h}."
assert _b not in (1, 7), f"Place {_b} is what you get when one of the two texts decides alone. Let both count: a[i] + b[i]."
assert _b == 4, f"With both, the piece is at place 4. Yours: {_b}. Add the similarities of the same piece i."
</script>
<div data-hint>The question is not searched at all in the first function.</div>
<div data-hint><code>a[i] + b[i]</code></div>
</py-cell>

The model got one line saying that it helps people search the staff handbook of a parcel locker company, and then: "Write a passage of the staff handbook that answers the question below. Write two or three sentences and nothing else." The question followed. For "My kid has a fever, do I still get my salary if I stay with them?" it wrote:

> As a responsible employee, it is your duty to maintain a healthy work environment. If you are unable to work due to a family emergency such as a fever, please notify your supervisor immediately. In such cases, your salary will be withheld until you are fully recovered and able to resume work.

The University question gains. The fever question loses: this is a passage about sick employees, and it pulls the search to sick leave. The piece about caring for a child falls from place 5 to 8, out of the first five. Averaged with the question it is still at 7.

### Step 3: split the question

A question with two parts needs two pieces. Search each part, then let the lists **take turns**: the best of each, then the second of each. Both parts get a place near the top.

<py-cell id="s3-split" title="Step 3 · one search per part" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rewrites,rewrite_replies,query_ways">
<script type="text/x-python" data-part="setup">
del take_turns, split_up        # yours to write
Q = {q["id"]: q for q in ASKS}
</script>
<script type="text/x-python" data-part="starter">
def take_turns(rankings):
    order = []
    for row in zip(*rankings):               # the best of each list, then the second of each ...
        for i in row:
            if ____:
                order.append(i)
    return order

def split_up(question):
    return take_turns([by_near(part) for part in ____])

two = Q["ht5"]["text"]
for part in queries("split", two):
    print(part, "->", by_near(part)[:3])
print("taking turns ->", split_up(two)[:4])
print("not split    ->", as_asked(two)[:4])
</script>
<script type="text/x-python" data-part="solution">
def take_turns(rankings):
    order = []
    for row in zip(*rankings):               # the best of each list, then the second of each ...
        for i in row:
            if i not in order:
                order.append(i)
    return order

def split_up(question):
    return take_turns([by_near(part) for part in queries("split", question)])

two = Q["ht5"]["text"]
for part in queries("split", two):
    print(part, "->", by_near(part)[:3])
print("taking turns ->", split_up(two)[:4])
print("not split    ->", as_asked(two)[:4])
</script>
<script type="text/x-python" data-part="check">
_t = take_turns([["a", "b", "c"], ["b", "d", "a"]])
assert len(_t) == len(set(_t)), f"A piece appears twice: {_t}. Add it only when it is not in order yet."
assert _t == ["a", "b", "d", "c"], f"a and b, then b (already there) and d, then c and a (already there): a, b, d, c. Yours: {_t}."
_two = Q["ht5"]["text"]
assert split_up(_two) == take_turns([by_near(part) for part in queries("split", _two)]), "Search the parts, not the whole question. The parts are queries('split', question)."
</script>
<div data-hint>Skip a piece that is already in the list: <code>i not in order</code>.</div>
<div data-hint>The parts come from the reply: <code>queries("split", question)</code>.</div>
</py-cell>

It works, and it was not needed. The unsplit question already had both pieces in front, because its embedding lies near both topics. That was the usual case here: in 13 of our 16 two-part questions, the plain search had both facts in the first five.

### Step 4: who was helped, who was hurt?

`share(ranking, q)` says which part of the facts is in the first five: 0, 0.5 or 1. We decided before the run to compare this number with the plain search, question by question.

<py-cell id="s4-count" title="Step 4 · helped and hurt" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rewrites,rewrite_replies,query_ways">
<script type="text/x-python" data-part="setup">
del helped_hurt                 # yours to write
</script>
<script type="text/x-python" data-part="starter">
def helped_hurt(find, questions):
    helped, hurt = [], []
    for q in questions:
        before = share(as_asked(q["text"]), q)
        after = ____
        if after > before:
            helped.append(q["id"])
        elif ____:
            hurt.append(q["id"])
    return helped, hurt

for split in ("practice", "held"):
    print(split)
    for name, find in WAYS.items():
        helped, hurt = helped_hurt(find, asks(split))
        print(f"   {name:16} {score(find, asks(split)):.3f}  helped {len(helped)}  hurt {len(hurt)}  {hurt}")
</script>
<script type="text/x-python" data-part="solution">
def helped_hurt(find, questions):
    helped, hurt = [], []
    for q in questions:
        before = share(as_asked(q["text"]), q)
        after = share(find(q["text"]), q)
        if after > before:
            helped.append(q["id"])
        elif after < before:
            hurt.append(q["id"])
    return helped, hurt

for split in ("practice", "held"):
    print(split)
    for name, find in WAYS.items():
        helped, hurt = helped_hurt(find, asks(split))
        print(f"   {name:16} {score(find, asks(split)):.3f}  helped {len(helped)}  hurt {len(hurt)}  {hurt}")
</script>
<script type="text/x-python" data-part="check">
_a, _b = helped_hurt(hyde, asks("held"))
assert len(_a) + len(_b) < 32, "Most questions did not change. An equal share belongs in neither list."
assert (len(_a), len(_b)) != (0, 0), "Nothing changed at all. after must use the new search: find(q['text'])."
assert "he1" in _b and "hc5" in _a, f"HyDE lost the fever question (he1) and won the University (hc5). Helped: {_a}. Hurt: {_b}."
assert (len(_a), len(_b)) == (4, 4), f"HyDE helps 4 held-out questions and hurts 4. Yours: {len(_a)} and {len(_b)}."
</script>
<div data-hint>The same call as for <code>before</code>, with <code>find</code> in place of <code>as_asked</code>.</div>
<div data-hint><code>after &lt; before</code></div>
</py-cell>

| Mean share of facts in the first 5 | Practice, 32 | Held out, 32 | Held out: helped | hurt |
|---|---|---|---|---|
| As asked | 0.891 | 0.781 | | |
| Multi-query | 0.797 | **0.828** | 4 | 3 |
| HyDE | 0.797 | 0.781 | 4 | 4 |
| HyDE + question | **0.922** | **0.828** | 4 | 2 |
| Split | 0.781 | 0.766 | 0 | 1 |

On practice, HyDE with the question was best and hurt nobody. So that was our choice. Held out it gained again, from 0.781 to 0.828, but it hurt two questions. Multi-query, which lost on practice, gained exactly as much. One question is worth 0.031 here, so the whole gain is a question and a half. Our second number, [[MRR|mrr]], which looks at how high the first right piece stands, does not even agree on practice: with HyDE and the question it *fell* from 0.820 to 0.792. Held out it rose from 0.737 to 0.761.

What we can say: with this small model, **every way of rewriting hurt some questions**, and keeping the original question limits the damage. Which way is best, 32 questions cannot tell.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 200" role="img" aria-label="All 64 questions: helped and hurt. Multi-query 4 and 6, HyDE 6 and 9, HyDE with the question 5 and 2, split 2 and 7.">
  <text x="12" y="30" font-size="19">of all 64 questions</text>
  <text x="146" y="56" font-size="16" class="soft">helped</text>
  <text x="222" y="56" font-size="16" class="soft">hurt</text>
  <text x="12" y="84" font-size="18">multi-query</text>
  <text x="164" y="84" font-size="18">4</text>
  <text x="232" y="84" font-size="18">6</text>
  <text x="12" y="112" font-size="18">HyDE</text>
  <text x="164" y="112" font-size="18">6</text>
  <text x="232" y="112" font-size="18">9</text>
  <text x="12" y="140" font-size="18">HyDE + question</text>
  <text x="164" y="140" font-size="18">5</text>
  <text x="232" y="140" font-size="18">2</text>
  <text x="12" y="170" font-size="18">split</text>
  <text x="164" y="170" font-size="18">2</text>
  <text x="232" y="170" font-size="18">7</text>
</svg>
</figure>

We read every rewrite of every question that got worse. This is what went wrong:

| Way | How it hurts | Example |
|---|---|---|
| Multi-query | It drops the detail that decides | "30 lockers are offline, whom do I call?" became "Who do I call for help with locker issues?" The answer depends on the 30 |
| HyDE | It invents a neighbouring topic and commits to it | "SEV3 first update" is about incidents. The passage described a software version "introduced in 2021" |
| Split | A part cannot stand alone, or there was nothing to split | "…is that time gone?" was searched without the flu and the vacation |

## Break it

<break-it id="b1">

**Experiment 1: one helpful example.** Our first multi-query prompt had a worked example in it, about a public library: "Can I keep a book longer?" and three rewordings. The final prompt has none. With the final prompt, multi-query hurts 3 of the 32 practice questions.

<predict-q id="b1-p" kind="number" answer="10">

How many did it hurt with the example?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the example leaks" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rewrites,rewrite_replies,query_ways">
<script type="text/x-python" data-part="starter">
first = lambda question: multi_query(question, run="first")       # the replies to the first prompt
for name, find in (("with the example", first), ("without", multi_query)):
    helped, hurt = helped_hurt(find, asks("practice"))
    print(f"{name:17} {score(find, asks('practice')):.3f}  helped {len(helped)}  hurt {len(hurt)}")

for q in asks("practice"):
    if q["id"] in ("pw1", "pc1", "pc5"):
        print("\n" + q["text"])
        for text in queries("multi", q["text"], "first"):
            print("   ", text)
</script>
</py-cell>

<div slot="why">

**Ten.** The small model copied from the example instead of learning the pattern from it. A question about SMS came back as a question about returning a book. The code BT-7704 became "the old locker code".

Nothing crashed, and the search returned five pieces as always. You only see this if you **log the rewrites and read them**. [Prompting with examples](#/l/8-building/prompting-examples) has more on what examples teach. We changed two prompts because of this, before any held-out question ran.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: split what belongs together.** "I caught the flu on my vacation, is that time gone?" The plain search has the right piece, *sick during a vacation*, at place 1. The splitting prompt returns one line: "Is that time gone?"

<predict-q id="b2-p" kind="choice">

Where is the right piece now?

- Still at place 1
- Between 2 and 10
- <span data-correct>Below 50</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a part that cannot stand alone" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rewrites,rewrite_replies,query_ways">
<script type="text/x-python" data-part="starter">
def safe_split(question):                  # the question itself is one of the searches
    return take_turns([by_near(text) for text in dict.fromkeys([question, *queries("split", question)])])

for q in ASKS:
    if q["id"] in ("pe5", "pc4", "pe3"):
        print(q["text"], "->", queries("split", q["text"]))
        print("    as asked", place(as_asked(q["text"]), q), "  split", place(split_up(q["text"]), q), "  with the question", place(safe_split(q["text"]), q))

for name, find in (("split", split_up), ("with the question", safe_split)):
    print(f"\n{name:18}", *(f"{s} {score(find, asks(s))}  helped/hurt {[len(x) for x in helped_hurt(find, asks(s))]}   " for s in ("practice", "held")), end="")
</script>
</py-cell>

<div slot="why">

**At 67.** "That" pointed at a flu and a vacation, and both are gone. A part must make sense to someone who has not read the rest.

The other two are worse: the model answered "Can you please repeat your question?", and we searched the handbook for that. Once it returned the example from its own prompt.

With the question itself among the searches, splitting no longer hurts anything. In our 64 questions it no longer helps anything either: it scores the same as the plain search, 0.891 on practice and 0.781 held out.

</div>
</break-it>

## In real models

What we expect to last:

- **A rewrite is a guess about what the user meant.** It adds words and loses words. Both change the search.
- **Keep the original question** in the mix, and fall back to it when the reply is empty, late or strange.
- **The weaker the search, the more there is to gain.** A good search has more to lose.
- **It costs one model call before the search can start.**

The HyDE paper (Gao et al., 2022) measured a large gain in its setting. Its embedding model had been trained without labelled questions and answers. On one public web search test, a quality score for the first ten results rose from 44.5 to 61.3, where BM25 had 50.6. The passages came from a model with 175 billion parameters. With an 11-billion one, the score rose only to 48.9.

Our embedding model is a different case. It was trained on many pairs of questions and answers, so it already puts a question near its answer. There is less left for HyDE to fix.

<right-now checked="2026-12-26">

**What papers and products say.** Read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| Source | What it says |
|---|---|
| Weller et al. (2024), 11 techniques, 24 retrieval models | Expansion "improves scores for weaker models, but generally harms stronger models" |
| RAG-Fusion (2024): multi-query with rank fusion in a company chatbot | Answers more complete, by the author's own reading. Some "strayed off topic". 34.6 seconds per answer against 19.5, in ten runs |
| Microsoft's search service, query rewriting (preview) | 1 to 10 rewrites. It searches with "the original query and the rewritten queries". If rewriting fails, the original is used |
| Microsoft, agentic retrieval | A model breaks a complex question into subqueries, which run at the same time |

Sources: [Weller et al.](https://arxiv.org/abs/2309.08541) · [RAG-Fusion](https://arxiv.org/abs/2402.03367) · [query rewriting](https://learn.microsoft.com/en-us/azure/search/semantic-how-to-query-rewrite) · [agentic retrieval](https://learn.microsoft.com/en-us/azure/search/agentic-retrieval-overview)

</right-now>

**What to do with this as an engineer**

1. Try [hybrid search](#/l/9-rag/hybrid-search) first. On our held-out questions, adding BM25 lifted the plain search from 0.781 to 0.859. None of the four rewrites in our table got that far, and BM25 needs no model call. (On practice it changed nothing: 0.891 with and without.)
2. Collect the real questions that fail. Is it the wording, or are there two parts? If neither, rewriting is the wrong tool.
3. Add one way, with the original question kept. Count helped **and** hurt.
4. Log every rewrite next to its question. Set a timeout, and search with the question when it expires.

## Go deeper

### Why a false passage can find a true one

An embedding model maps texts with similar content to nearby points. A question is short and has the form of a question. A handbook passage is longer, states facts and uses office words. HyDE moves the search from the first region to the second. The paper describes the generated passage as unreal, with possible "false details", and says the encoder's "dense bottleneck" filters them out: a few hundred numbers cannot store every detail, so "123 Main Street" barely moves the point.

The *topic* does move it. If the model guesses the wrong topic, the whole search goes there. For "Somebody got the same number twice, is that bad?" the right piece is about codes sent twice after an outage. The passage was about two lockers with one number, and the piece fell from place 1 to 31.

<figure class="hand-note">
<svg viewBox="0 0 460 206" role="img" aria-label="A map of meaning. The question lies on the left, the handbook pieces on the right. A made-up passage with a false address but the right topic lands among the right pieces. A passage with the wrong topic lands among the wrong pieces.">
  <text x="12" y="106" font-size="19">question</text>
  <circle class="ink" cx="100" cy="100" r="5"/>
  <path class="ink" d="M110 94 Q190 48 268 50 M256 43 L270 50 L257 58"/>
  <path class="ink no" d="M110 106 Q190 156 268 154 M256 147 L270 154 L257 162"/>
  <circle class="ink hl" cx="310" cy="50" r="30"/>
  <circle class="ink" cx="310" cy="154" r="30"/>
  <text x="350" y="46" font-size="18">right pieces</text>
  <text x="350" y="68" font-size="14.5" class="soft">false address: ok</text>
  <text x="350" y="150" font-size="18">wrong pieces</text>
  <text x="350" y="172" font-size="16" class="soft">false topic: lost</text>
  <text x="12" y="198" font-size="16" class="soft">HyDE moves the search to where answers live</text>
</svg>
</figure>

The paper also does not trust one passage. It samples several and averages their embeddings, with the question's own embedding as one more member:

`v = (f(passage 1) + … + f(passage N) + f(question)) / (N + 1)`

Our "HyDE + question" is this formula with N = 1. Here is why the sum of similarities is enough. The similarity of a piece *d* with the average is `d · (a + b) / 2`, divided by the length of the average. That length is the same number for every piece, so it cannot change the order. What remains is `d · a + d · b`.

### Protect the numbers

Our final multi-query prompt says: "Copy every code, name and number exactly." The model still turned "430 lockers are offline" into "the lockers being offline". An instruction is a wish. A check is code: drop every rewording that lost a code or a number.

<py-cell id="d1-guard" title="Exercise · a guard for codes and numbers" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rewrites,rewrite_replies,query_ways">
<script type="text/x-python" data-part="starter">
import re

def codes(text):
    """Every word with a digit in it: {'30'}, {'BX-210'}, {'E17'}"""
    return {word.upper() for word in re.findall(r"\w*\d[\w-]*", text)}

def faithful(question, line):
    """Does the line still have every code of the question? It may have more."""
    return ____

def guarded(question):
    lines = [line for line in queries("multi", question) if ____]
    return fuse([by_near(text) for text in dict.fromkeys([question, *lines])])

for split in ("practice", "held"):
    for name, find in (("multi-query", multi_query), ("guarded", guarded)):
        helped, hurt = helped_hurt(find, asks(split))
        print(f"{split:9} {name:12} {score(find, asks(split)):.3f}  helped {helped}  hurt {hurt}")
</script>
<script type="text/x-python" data-part="solution">
import re

def codes(text):
    """Every word with a digit in it: {'30'}, {'BX-210'}, {'E17'}"""
    return {word.upper() for word in re.findall(r"\w*\d[\w-]*", text)}

def faithful(question, line):
    """Does the line still have every code of the question? It may have more."""
    return codes(question) <= codes(line)

def guarded(question):
    lines = [line for line in queries("multi", question) if faithful(question, line)]
    return fuse([by_near(text) for text in dict.fromkeys([question, *lines])])

for split in ("practice", "held"):
    for name, find in (("multi-query", multi_query), ("guarded", guarded)):
        helped, hurt = helped_hurt(find, asks(split))
        print(f"{split:9} {name:12} {score(find, asks(split)):.3f}  helped {helped}  hurt {hurt}")
</script>
<script type="text/x-python" data-part="check">
assert not faithful("30 lockers are offline", "Which lockers are offline?"), "The 30 is gone, so this line must be dropped."
assert faithful("Who is on extension 35?", "Who answers extension 35 in 2026?"), "A line may add a number. Test that the question's codes are a subset of the line's: codes(question) <= codes(line)."
assert faithful("How long are invoices kept?", "What is the rule for invoices?"), "A question without codes has nothing to lose, so every line passes."
assert "hc6" not in helped_hurt(guarded, asks("held"))[1], "hc6 (30 lockers) should be repaired. Is faithful used as the filter in guarded?"
</script>
<div data-hint>Sets can be compared: <code>small &lt;= large</code> is true when everything in small is also in large.</div>
<div data-hint>Keep a line when <code>faithful(question, line)</code>.</div>
</py-cell>

Practice rises from 0.797 to 0.828 and held out from 0.828 to 0.859: one question repaired in each. Do not read this as a test. We wrote the guard *after* reading the held-out replies, so it was made for these failures. It is still cheap and hard to argue with. It does not protect names ("University"), or numbers written as words ("six months").

### Rewrite only when the search looks weak?

A tempting saving: search first, and call the model only when the best similarity is low. The cutoff comes from practice: the smallest one that reaches the best score there.

<py-cell id="d2-gate" title="Exercise · a gate before the model call" uses="bm25,fusion,handbook,handbook_long,agentic_search,pieces,pair_scores,rewrites,rewrite_replies,query_ways">
<script type="text/x-python" data-part="starter">
CUTOFFS = (0, 0.35, 0.45, 0.55, 1)

def weak(question, cutoff):
    """Is even the nearest piece less similar than the cutoff?"""
    return ____

def gated(cutoff):
    return lambda question: hyde_and_question(question) if weak(question, cutoff) else as_asked(question)

def choose(questions):
    """The smallest cutoff with the best score."""
    return max(CUTOFFS, key=lambda c: (____, -c))

print("chosen on practice:", choose(asks("practice")))
for split in ("practice", "held"):
    for c in CUTOFFS:
        calls = sum(weak(q["text"], c) for q in asks(split))
        print(f"{split:9} cutoff {c:4}  {calls:2} model calls  {score(gated(c), asks(split)):.3f}")
</script>
<script type="text/x-python" data-part="solution">
CUTOFFS = (0, 0.35, 0.45, 0.55, 1)

def weak(question, cutoff):
    """Is even the nearest piece less similar than the cutoff?"""
    return max(near(question).values()) < cutoff

def gated(cutoff):
    return lambda question: hyde_and_question(question) if weak(question, cutoff) else as_asked(question)

def choose(questions):
    """The smallest cutoff with the best score."""
    return max(CUTOFFS, key=lambda c: (score(gated(c), questions), -c))

print("chosen on practice:", choose(asks("practice")))
for split in ("practice", "held"):
    for c in CUTOFFS:
        calls = sum(weak(q["text"], c) for q in asks(split))
        print(f"{split:9} cutoff {c:4}  {calls:2} model calls  {score(gated(c), asks(split)):.3f}")
</script>
<script type="text/x-python" data-part="check">
_he4 = next(q["text"] for q in ASKS if q["id"] == "he4")
assert weak(_he4, 0.35), "The wrong box: its nearest piece has a similarity of 0.18, below 0.35. Compare the largest value of near(question) with the cutoff."
assert not weak("When do I stop new deliveries to offline lockers?", 0.35), "This question has a piece at 0.68, so the search is not weak. Use the largest similarity, not the smallest."
assert choose(asks("practice")) != 1, "Several cutoffs reach the best score. Compare the score first, then prefer the smaller cutoff: (score(gated(c), questions), -c)."
assert choose(asks("practice")) == 0.35, f"On practice 0.35 already reaches 0.922. Yours: {choose(asks('practice'))}."
</script>
<div data-hint>The best similarity is <code>max(near(question).values())</code>.</div>
<div data-hint>The first part of the key is the score of this gate: <code>score(gated(c), questions)</code>.</div>
</py-cell>

On practice the gate looks perfect: the full gain with 3 model calls instead of 32. Held out, the same cutoff makes 5 calls and gains nothing: 0.781. It rescued the wrong box and lost the "same number twice". Cutoffs of 0.45 and 0.55 do better there, but we may not pick them after looking. A low similarity says that the words are unusual. It does not say that a rewrite will help.

### With hybrid search the order changes again

We fixed a second table in advance: every rewrite searched with BM25 *and* embeddings.

| Share of facts in the first 5 | Practice | Held out |
|---|---|---|
| Hybrid, as asked | **0.891** | 0.859 |
| Multi-query | 0.828 | 0.891 |
| HyDE | 0.766 | 0.734 |
| HyDE + question | 0.859 | 0.891 |
| Split | 0.781 | **0.906** |

HyDE alone is the worst in both columns. That fits: BM25 looks for exact words, and an invented passage is full of words that nobody asked about. Splitting is worst but one on practice and best held out. Its two held-out wins came from questions with one part, which the model had simply reworded. So "splitting works" would be the wrong lesson from the best number in the table.

### Is 4 against 2 luck?

HyDE with the question helped 4 held-out questions and hurt 2. If it made no difference, each of the six changes would be a coin toss, and a split at least this uneven comes up 69% of the time. This is no evidence at all. You would need many more questions to see an effect of this size. [Comparing two versions](#/l/11-evals/comparing-two-versions) builds the test, and [sample size](#/l/11-evals/sample-size-and-confidence) says how many.

### What it costs

Median per reply, on rented servers with 4 processor threads and no graphics card:

| Way | Tokens written (practice) | Seconds, practice questions, first server | Seconds, held-out questions, second server |
|---|---|---|---|
| Multi-query | 48 | 7.6 | 10.0 |
| HyDE | 63 | 8.9 | 12.5 |
| Split | 11 | 2.9 | 5.5 |

A hosted model on graphics cards is much faster. We did not time one. The shape stays: the time grows with the tokens written, and the user waits for all of it, because the search cannot start before the reply ends. Two ways to hide it: start the plain search at the same moment, and run the searches for the rewrites side by side.

### Splitting is not hopping

All parts of a split run at once, so no part may need the answer of another. "Who leads the team that owns the North depot?" is different: you can only search for the leader once you know the team. Self-ask (Press et al., 2022) handles that by letting the model ask and answer follow-up questions one after the other, with a search engine if you like. That is a loop: [agentic search](#/l/9-rag/agentic-search).

There is a fourth rewrite that chats need. "And how long does that take?" has to become a full question, using the messages before it. Our questions stand alone, so we did not measure it.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Rewrites about a foreign topic | The prompt's example leaks | Search the log for words of the example |
| Answers cite something that is in no document | The HyDE passage went into the answer prompt | Print the final prompt. Only retrieved pieces belong there |
| Exact codes stopped working | The rewrite dropped or changed them | Compare the codes before and after, as in the exercise |
| One result ranks too high after joining | Identical rewordings were each counted | Remove repeats before searching |
| "Here are three versions:" is searched | The reply is not cleaned | Log the parsed queries, not only the reply |
| Search fails when the model is down | No fallback to the question | Make the call time out in a test |

### Interview questions

**Users complain that search finds nothing for casual wording. What do you do first?** Collect those questions, label the right pages, and measure hybrid search. Only then a rewrite, with the original kept.

**HyDE writes false facts. Why is it still used?** The passage is only a search key. False details barely move an embedding. A false topic does.

**When is HyDE a bad fit?** When exact codes matter, when the search is keyword based, when the model does not know the domain, or when the search is already strong.

**Multi-query or a reranker?** Multi-query can bring in pieces that were far down. A reranker only orders what was found. They combine: rewrite for recall, rerank for order.

**Average quality rose. Do you ship?** Look at the questions that got worse. If they are the common ones, or the ones with codes, a better average is a bad trade.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What does HyDE search with, and what must never happen to that text?

<div slot="answer">

With a passage that a model made up as an answer, instead of the question. It must never be shown to the user or go into the answer prompt as a source.

</div>
</recall-q>
<recall-q id="r2">

Name one typical way in which each of the three rewrites hurts.

<div slot="answer">

Multi-query drops the detail that decides, such as "30 lockers". HyDE invents a neighbouring topic. Splitting makes parts that cannot stand alone, such as "Is that time gone?".

</div>
</recall-q>
<recall-q id="r3">

What is the cheapest protection against a bad rewrite, and what else do you try before rewriting at all?

<div slot="answer">

Keep the original question among the searches. Before rewriting, try hybrid search: on our held-out questions it gained more than any of the four rewrites did with embeddings alone, without a model call.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="gao-hyde-2022,weller-expansions-fail,rackauckas-rag-fusion,microsoft-query-rewriting,press-self-ask"></res-list>

A rewrite changes the question. The next lesson changes the library instead: [contextual retrieval](#/l/9-rag/contextual-retrieval) adds a line of context to each piece before it is stored.
