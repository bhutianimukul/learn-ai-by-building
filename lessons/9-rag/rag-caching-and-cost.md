---
id: 9-rag/rag-caching-and-cost
title: Production RAG: caching and cost
build: An embedding cache, a search cache and an answer cache with keys that cannot go stale, and the bill for a week of questions before and after.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["token-pricing", "embedding"]
widget: rag-caching-and-cost
sources:
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - Anthropic, Prompt caching (minimum length) | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-26
  - OpenAI, API pricing (embeddings) | https://developers.openai.com/api/docs/pricing | opened 2026-12-26
  - Voyage AI, Pricing (rerankers) | https://docs.voyageai.com/docs/pricing | opened 2026-12-26
  - LangChain, Embedding models (caching) | https://docs.langchain.com/oss/python/integrations/embeddings | opened 2026-12-26
---

A RAG system does the same work again and again. The same question arrives in the morning and in the afternoon, and each time it is embedded, searched, reranked and answered. A cache can skip any of these steps. This lesson builds three caches and shows which one saves money, which one saves almost nothing, and which one quietly serves yesterday's truth.

### What runs on this page

- **No model is called and nothing is spent.** The page counts how often each step *would* be paid, and multiplies by real prices.
- **The traffic is invented:** 1,000 questions over five days. Popular questions come back often. 45% carry a parcel number, so nobody asks exactly them again. Your traffic will differ, and it decides the result.
- **The token counts are assumed:** 12 for a question, 300 for the rules, 500 a page, 3 pages in the prompt, 150 for the answer, 20 candidates for the reranker.
- **The search is real**, over the 25 pages of an invented handbook. It is [keyword search](#/l/9-rag/keyword-search-bm25), because a browser cannot embed new text here. The embedding step is only billed.

## Predict

<predict-q id="p-where" kind="choice">

One question costs money at three steps: embed the question, rerank 20 candidates, and write the answer. You may cache only one step. Where is the money?

- Embedding the question
- Reranking
- <span data-correct>Writing the answer</span>

<div slot="reveal">

**The answer, with 91%.** Reranking is 9%. Embedding the question is less than a hundredth of one percent. You will compute it in step 1. "We cache the embeddings" is a common first step, and for questions it changes nothing on the bill.

</div>
</predict-q>

## Play

The box runs the whole week with the caches you tick.

1. Tick **embeddings**, then **search**, then **answers, after the search**. Which tick moves the bill?
2. Untick all. Tick **answers, before the search**, and set the lifetime to "for ever". It saves a little more. Look at the number of stale answers.
3. Set "asked only once" to 70%. What is left of the saving?

<rag-bill id="rb"></rag-bill>

The player follows one popular question through the caches you ticked: on Monday, again an hour later, and after somebody edited the page.

<flow-player flow="rag-cache-path" input-from="#rb" title="The same question three times"></flow-player>

## The idea

A cache is a dictionary in front of something expensive. You know that from any backend. What is particular in RAG is that the expensive thing is a chain, and that every step has different inputs.

**The rule: the key must name everything that can change the result.**

| Cache | Skips | The key must hold |
|---|---|---|
| Embeddings | The embedding model | The text, the embedding model |
| Search | Embedding, search, reranking | The question, the version of the index, the filters and rights, the number of results |
| Answer | The answer model | The question, **the pages with their versions**, the prompt version, the model |

If the key names everything, an entry can never be wrong. It can only be useless, because nobody asks for that key any more. Nobody has to delete it at the right moment.

By hand. The refund page changes on Wednesday:

| | Key | Result |
|---|---|---|
| Monday | ("how large a refund", refund-policy **v1**) | miss: the model writes "40 euros" |
| Tuesday | ("how large a refund", refund-policy **v1**) | hit |
| Thursday | ("how large a refund", refund-policy **v2**) | miss: the model reads the new page |

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Put the answer cache after the search. The search finds the pages, their versions go into the key, and the model runs only for a new key.">
  <text x="12" y="38" font-size="19">question</text>
  <path class="ink" d="M92 32 L122 32 M113 25 L124 32 L113 39"/>
  <text x="134" y="38" font-size="19">search</text>
  <path class="ink" d="M196 32 L226 32 M217 25 L228 32 L217 39"/>
  <text x="238" y="38" font-size="19">pages, v1</text>
  <path class="ink" d="M272 48 L272 76 M265 67 L272 78 L279 67"/>
  <text x="196" y="102" font-size="20">question + pages, v1</text>
  <path class="ink hl" d="M194 110 Q290 117 384 109"/>
  <text x="12" y="102" font-size="18">the key</text>
  <text x="12" y="144" font-size="18">page edited: v2, another key, a fresh answer</text>
  <text x="12" y="174" font-size="16" class="soft">nobody has to delete anything</text>
</svg>
</figure>

**So look for the answer after the search, not before it.** The search costs 9% and tells you which pages the answer rests on. With them in the key, you skip the 91% safely. This is how build systems work: the output is stored under a hash of all inputs. The comparison stops at the model. A build gives the same output for the same input. A model may not, so the cache also freezes one of several possible answers.

<predict-q id="p-early" kind="choice">

A colleague puts the answer cache in front of everything, with the question as the only key. What does it save compared with the cache after the search, and what does it risk?

- It saves much more, and risks nothing
- <span data-correct>It also skips the search, about 9% more on each hit, and can serve answers from old pages</span>
- It saves less

<div slot="reveal">

It skips embedding and reranking too. But it does not know which pages are current. You will count the outdated answers in Break it.

</div>
</predict-q>

## Code along

Already loaded: `WEEK` (the questions, each with `hour` and `text`), `search(text)`, `index_version(hour)`, `page_version(page, hour)`, and `cost(step)`.

### Step 1: what one question costs

<py-cell id="s1-cost" title="Step 1 · three steps, three prices">
<script type="text/x-python" data-part="starter">
# Dollars per million tokens, read on vendors' pages on 2026-12-26. Put today's here.
EMBED, RERANK, INPUT, OUTPUT = 0.02, 0.05, 2.00, 10.00

def question_cost(question=12, rules=300, page=500, pages=3, candidates=20, reply=150):
    embed = question * EMBED
    rerank = ____ * RERANK                       # the reranker reads the question again with EVERY candidate
    answer = ____ * INPUT + reply * OUTPUT       # what does the model read?
    return {"embed": embed / 1e6, "rerank": rerank / 1e6, "answer": answer / 1e6}

steps = question_cost()
total = sum(steps.values())
for name, dollars in steps.items():
    print(f"{name:7} ${dollars:.8f}   {dollars / total:7.3%}")
print(f"1,000 questions: ${1000 * total:.2f}")
</script>
<script type="text/x-python" data-part="solution">
# Dollars per million tokens, read on vendors' pages on 2026-12-26. Put today's here.
EMBED, RERANK, INPUT, OUTPUT = 0.02, 0.05, 2.00, 10.00

def question_cost(question=12, rules=300, page=500, pages=3, candidates=20, reply=150):
    embed = question * EMBED
    rerank = candidates * (question + page) * RERANK                       # the reranker reads the question again with EVERY candidate
    answer = (rules + pages * page + question) * INPUT + reply * OUTPUT       # what does the model read?
    return {"embed": embed / 1e6, "rerank": rerank / 1e6, "answer": answer / 1e6}

steps = question_cost()
total = sum(steps.values())
for name, dollars in steps.items():
    print(f"{name:7} ${dollars:.8f}   {dollars / total:7.3%}")
print(f"1,000 questions: ${1000 * total:.2f}")
</script>
<script type="text/x-python" data-part="check">
_s = question_cost()
assert abs(_s["rerank"] - 20 * 512 * 0.05 / 1e6) < 1e-12, f"20 candidates of 500 tokens, each read together with the 12 tokens of the question: 20 x 512 = 10,240 tokens. Yours: {_s['rerank'] * 1e6 / 0.05:,.0f}."
assert abs(_s["answer"] - (1812 * 2 + 1500) / 1e6) < 1e-12, f"The model reads the rules, 3 pages and the question: 300 + 1,500 + 12 = 1,812 tokens. Yours: {(_s['answer'] * 1e6 - 1500) / 2:,.0f}."
assert question_cost(pages=6)["answer"] > _s["answer"] and question_cost(candidates=40)["rerank"] == 2 * _s["rerank"], "Use the parameters, not fixed numbers."
</script>
<div data-hint>The reranker: <code>candidates * (question + page)</code> tokens.</div>
<div data-hint>The model reads the rules, all pages in the prompt, and the question.</div>
</py-cell>

$5.64 for 1,000 questions. The answer takes $5.12 of it, the reranker $0.51, and the embeddings $0.0002.

### Step 2: a cache, and a key that ignores typing

Two people type the same question differently. `clean` makes one key of both. It must not go too far: BX-200 and BX-210 are different machines.

<py-cell id="s2-cached" title="Step 2 · cached(store, key, make)">
<script type="text/x-python" data-part="starter">
def clean(text):
    """The same key for the same question: lower case, single spaces, no question mark at the end."""
    return ____

def cached(store, key, make):
    """Return store[key]. Call make() only when the key is new."""
    if ____:
        store[key] = make()
    return store[key]

for text in ("What does error E41 mean?", "  what does error  e41 mean ", "What does error E17 mean?"):
    print(repr(clean(text)))

calls, store = [], {}
def no_results():                      # an expensive search that finds nothing
    calls.append("search")
    return []
for _ in range(3):
    cached(store, "wifi password", no_results)
print("the search ran", len(calls), "time(s)")
</script>
<script type="text/x-python" data-part="solution">
def clean(text):
    """The same key for the same question: lower case, single spaces, no question mark at the end."""
    return " ".join(text.lower().split()).rstrip("?").strip()

def cached(store, key, make):
    """Return store[key]. Call make() only when the key is new."""
    if key not in store:
        store[key] = make()
    return store[key]

for text in ("What does error E41 mean?", "  what does error  e41 mean ", "What does error E17 mean?"):
    print(repr(clean(text)))

calls, store = [], {}
def no_results():                      # an expensive search that finds nothing
    calls.append("search")
    return []
for _ in range(3):
    cached(store, "wifi password", no_results)
print("the search ran", len(calls), "time(s)")
</script>
<script type="text/x-python" data-part="check">
assert clean("  What does   error E41 mean? ") == "what does error e41 mean", f"Expected 'what does error e41 mean'. Yours: {clean('  What does   error E41 mean? ')!r}. text.lower(), then ' '.join(text.split()), then rstrip('?')."
assert clean("Restart a BX-200?") != clean("Restart a BX-210?"), "BX-200 and BX-210 got the same key. Their owners would get each other's instructions. Keep the digits."
_n = []
_st = {}
for _ in range(3):
    cached(_st, "k", lambda: _n.append(1) or [])
assert len(_n) == 1, f"make() ran {len(_n)} times for one key. An empty result is a result too: test `key not in store`, not whether the stored value is true."
assert cached({"a": 1}, "a", lambda: 2) == 1, "A stored value must be returned as it is."
</script>
<div data-hint><code>" ".join(text.split())</code> turns any run of spaces into one and drops those at the ends.</div>
<div data-hint>The cell should print "1 time(s)". With <code>if not store.get(key)</code> an empty list counts as missing.</div>
</py-cell>

### Step 3: the key of an answer

<py-cell id="s3-key" title="Step 3 · everything that can change the answer">
<script type="text/x-python" data-part="starter">
import hashlib
import json

PROMPT_VERSION, MODEL = "rules-7", "model-a"

def answer_key(question, sources, prompt=PROMPT_VERSION, model=MODEL):
    """sources: a list of (page id, version), in the order in which they stand in the prompt."""
    parts = [____]
    return hashlib.sha256(json.dumps(parts).encode()).hexdigest()[:16]

monday = answer_key("how large a refund", [("refund-policy", 1), ("code-expired", 1)])
thursday = answer_key("how large a refund", [("refund-policy", 2), ("code-expired", 1)])
print("Monday  ", monday)
print("Thursday", thursday, "(the page was edited)")
</script>
<script type="text/x-python" data-part="solution">
import hashlib
import json

PROMPT_VERSION, MODEL = "rules-7", "model-a"

def answer_key(question, sources, prompt=PROMPT_VERSION, model=MODEL):
    """sources: a list of (page id, version), in the order in which they stand in the prompt."""
    parts = [question, sources, prompt, model]
    return hashlib.sha256(json.dumps(parts).encode()).hexdigest()[:16]

monday = answer_key("how large a refund", [("refund-policy", 1), ("code-expired", 1)])
thursday = answer_key("how large a refund", [("refund-policy", 2), ("code-expired", 1)])
print("Monday  ", monday)
print("Thursday", thursday, "(the page was edited)")
</script>
<script type="text/x-python" data-part="check">
_k = answer_key("q", [("a", 1), ("b", 1)], "p1", "m1")
assert _k == answer_key("q", [("a", 1), ("b", 1)], "p1", "m1"), "The same inputs must give the same key."
assert _k != answer_key("q2", [("a", 1), ("b", 1)], "p1", "m1"), "Another question got the same key. Put `question` into parts."
assert _k != answer_key("q", [("a", 2), ("b", 1)], "p1", "m1"), "Page a went from version 1 to 2 and the key stayed the same, so the old answer would be served. Put the whole `sources` into parts, not only the page ids."
assert _k != answer_key("q", [("a", 1), ("b", 1)], "p2", "m1"), "You changed the instructions and old answers would still be served. Add `prompt`."
assert _k != answer_key("q", [("a", 1), ("b", 1)], "p1", "m2"), "You changed the model and old answers would still be served. Add `model`."
</script>
<div data-hint>Four things: the question, the sources with versions, the prompt, the model.</div>
<div data-hint><code>[question, sources, prompt, model]</code></div>
</py-cell>

For the version of a page, use a [[fingerprint]] of its text. The job that [keeps the index in sync](#/l/9-rag/keeping-an-index-in-sync) already computes one.

### Step 4: the week, before and after

Now the chain. Money is spent only inside a `make` function, so a hit costs nothing.

<py-cell id="s4-week" title="Step 4 · a thousand questions" uses="handbook,bm25,rag_bill" needs="s2-cached,s3-key">
<script type="text/x-python" data-part="starter">
def ask(q, stores, paid):
    question, hour = clean(q["text"]), q["hour"]

    def full_search():
        cached(stores["embed"], question, lambda: paid.append("embed"))
        paid.append("rerank")
        return search(q["text"])

    # Any edit to the handbook may change what the best pages are.
    pages = cached(stores["search"], (question, ____), full_search)
    sources = [(page, ____) for page in pages]
    cached(stores["answer"], answer_key(question, sources), lambda: paid.append("answer"))

def week(new_stores):
    stores, paid = new_stores(), []
    for q in WEEK:
        ask(q, stores, paid)
    return paid

empty = lambda: {"embed": {}, "search": {}, "answer": {}}
paid = week(empty)
before = 1000 * sum(cost(step) for step in ("embed", "rerank", "answer"))
after = sum(cost(step) for step in paid)
print({step: paid.count(step) for step in ("embed", "rerank", "answer")}, "of 1,000 each")
print(f"before ${before:.2f}   after ${after:.2f}   saved {1 - after / before:.0%}")
</script>
<script type="text/x-python" data-part="solution">
def ask(q, stores, paid):
    question, hour = clean(q["text"]), q["hour"]

    def full_search():
        cached(stores["embed"], question, lambda: paid.append("embed"))
        paid.append("rerank")
        return search(q["text"])

    # Any edit to the handbook may change what the best pages are.
    pages = cached(stores["search"], (question, index_version(hour)), full_search)
    sources = [(page, page_version(page, hour)) for page in pages]
    cached(stores["answer"], answer_key(question, sources), lambda: paid.append("answer"))

def week(new_stores):
    stores, paid = new_stores(), []
    for q in WEEK:
        ask(q, stores, paid)
    return paid

empty = lambda: {"embed": {}, "search": {}, "answer": {}}
paid = week(empty)
before = 1000 * sum(cost(step) for step in ("embed", "rerank", "answer"))
after = sum(cost(step) for step in paid)
print({step: paid.count(step) for step in ("embed", "rerank", "answer")}, "of 1,000 each")
print(f"before ${before:.2f}   after ${after:.2f}   saved {1 - after / before:.0%}")
</script>
<script type="text/x-python" data-part="check">
_p = week(empty)
_r, _a = _p.count("rerank"), _p.count("answer")
assert _r != 1000, "Every question searched again, so the search cache never hit. Is `hour` itself in the key? Use index_version(hour), which changes only when a page is edited."
assert _r != 459, "The search cache was never refreshed, although pages were edited three times. Put index_version(hour) into its key."
assert _r == 506, f"The search should be paid 506 times. Yours: {_r}. The key is (question, index_version(hour))."
assert _a != 459, "Answers were kept although their page changed. The version of a page is page_version(page, hour)."
assert _a == 468, f"The model should be paid 468 times. Yours: {_a}. Use page_version(page, hour): with index_version every edit throws all answers away."
</script>
<div data-hint>The search key needs the version of the whole index: <code>index_version(hour)</code>.</div>
<div data-hint>A source needs the version of that one page: <code>page_version(page, hour)</code>.</div>
</py-cell>

**$5.64 becomes $2.66, 53% less, and no answer rests on an old page.** Added one at a time:

| Caches | The week | Paid answers |
|---|---|---|
| none | $5.64 | 1,000 |
| embeddings | $5.64 | 1,000 |
| + search | $5.38 | 1,000 |
| + answers | $2.66 | 468 |

Two details. Three edits cost 47 extra searches and only 9 extra answers. An edit empties the search cache, because any page might now rank higher. It touches only the answers that rest on that page. And `clean` was worth 14 cents: with the raw text as the key, the week costs $2.79.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="Embedding cache for questions: nothing. Search cache: 4 percent. Answer cache: 48 percent.">
  <text x="12" y="32" font-size="19">what each one saved</text>
  <text x="12" y="70" font-size="18">embeddings</text>
  <text x="190" y="70" font-size="18">0%</text>
  <text x="12" y="102" font-size="18">search</text>
  <text x="190" y="102" font-size="18">4%</text>
  <text x="12" y="134" font-size="18">answers</text>
  <text x="190" y="134" font-size="18">48%</text>
  <path class="ink hl" d="M186 141 Q206 146 232 140"/>
  <text x="12" y="172" font-size="16" class="soft">of $5.64, on invented traffic</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: the answer cache in front.** The key is the question only. Three pages are edited during the week, at hours 30, 60 and 90. We try lifetimes of 6 hours, 24 hours, and for ever. Such a lifetime is often called TTL, "time to live".

<predict-q id="b1-p" kind="choice">

With entries that live for ever, it hits 541 times. How many of those answers rest on a page that has changed since?

- 3, one for each edit
- About 15
- <span data-correct>More than 100</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · lifetime against truth" uses="handbook,bm25,rag_bill">
<script type="text/x-python" data-part="starter">
for hours in (6, 24, None):
    r = run(WEEK, ("early",), hours=hours)
    print(f"before the search, {str(hours or 'for ever'):8} {r['dollars']:.2f} dollars, {r['hits']['early']} hits, {r['stale']:3} stale answers")
r = run(WEEK, ("embed", "search", "answer"))
print(f"after the search            {r['dollars']:.2f} dollars, {r['hits']['answer']} hits, {r['stale']:3} stale answers")
</script>
</py-cell>

<div slot="why">

**140 stale answers**, to save 7 cents more: $2.59 against $2.66. The edited pages are popular, so each edit poisons a stream of answers.

A lifetime limits the damage and does not remove it. With 24 hours there are still 25 stale answers, and the week costs $2.89, *more* than the cache after the search. With 6 hours there is 1, at $3.53. You pay with hits for a promise that is still only "mostly".

A cache in front has its place. It answers faster, because it skips the search. Use it when a page of yesterday is acceptable, and write down for how long. For anything with money, rights or safety in it, look after the search.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: raise the hit rate.** Almost half of the questions carry a parcel number. Somebody has an idea: replace every number in the key with `#`.

<predict-q id="b2-p" kind="choice">

The bill falls from $2.66 to $0.31. What did we buy that with?

- Nothing, parcel numbers do not matter for these questions
- <span data-correct>Almost one question in five is answered from the wrong page</span>
- Two or three odd answers

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · a key that forgets" uses="handbook,bm25,rag_bill">
<script type="text/x-python" data-part="starter">
import re

def no_numbers(text):
    return re.sub(r"\d+", "#", clean(text))

print(no_numbers("How do I restart a BX-200?"), "|", no_numbers("How do I restart a BX-210?"))
for name, key in (("clean     ", clean), ("no numbers", no_numbers)):
    r = run(WEEK, ("embed", "search", "answer"), key=key)
    print(f"{name}  {r['dollars']:.2f} dollars, answered from the wrong first page: {r['wrong']} of 1,000")
</script>
</py-cell>

<div slot="why">

**186 of 1,000.** E41 and E17 became one error, BX-200 and BX-210 one machine. Whoever asked first decides what the others get. The dashboard shows a wonderful hit rate and a small bill, and no error.

The parcel number really is noise here. The way to remove it is by name: strip "My parcel is 40002." with a rule for exactly that, and test the rule on pairs that must stay apart. The same danger, with similar meanings and not equal keys, is the subject of [semantic caching](#/l/12-production/prompt-and-semantic-caching).

</div>
</break-it>

## In real models

What we expect to last:

- **The money is at the end of the chain**, where the large model reads and writes. Measure your own split before you build a cache.
- **Complete keys beat clever deletion.** Put versions into the key.
- **The traffic sets the ceiling.** A cache can only save what is asked again.
- **Report three numbers together:** dollars, hit rate, and wrong or stale answers. A hit rate alone rewards bad keys.

<right-now checked="2026-12-26">

**Prices used in this lesson**, dollars per million tokens, read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| Step | Model | Price |
|---|---|---|
| Embedding | OpenAI text-embedding-3-small | 0.02 |
| Embedding, larger | OpenAI text-embedding-3-large | 0.13 |
| Reranking | Voyage rerank-3 | 0.05 |
| Answer | Claude Sonnet 5.6 | 2.00 in, 10.00 out |
| Answer, small model | Claude Haiku 5.5, prompts up to 100,000 tokens | 0.10 in, 0.50 out |

- Voyage counts "(the number of query tokens × the number of documents) + sum of the number of tokens in all documents". That is the formula of step 1.
- LangChain's `CacheBackedEmbeddings` stores embeddings under a hash of the text. The `namespace` that separates models is empty by default, and the page advises to "always set" it. It "does not cache query embeddings by default".
- Anthropic's prompt cache needs a start of at least 512 tokens for Sonnet 5.6. Shorter starts are processed without caching, "and returns no error". The 300 tokens of rules here are too short for it.

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [Anthropic: prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [OpenAI: pricing](https://developers.openai.com/api/docs/pricing) · [Voyage: pricing](https://docs.voyageai.com/docs/pricing) · [LangChain: embeddings](https://docs.langchain.com/oss/python/integrations/embeddings)

</right-now>

**What to do with this as an engineer**

1. Log each question with the tokens, dollars and time of every step. No time was measured on this page. The [cost ledger](#/l/12-production/cost-per-successful-task) has the format.
2. Take a week of logs, clean the questions, and count how many come twice. That is your ceiling, before you write any cache.
3. Try the other levers too. With a small model for the answer, 1,000 questions cost $0.77 and not $5.64, if the answers stay good enough. Your [evals](#/l/8-building/first-eval) decide that.
4. Add the answer cache after the search. Store the sources with each entry.

## Go deeper

### The ceiling comes from the traffic

The same three caches on other weeks:

| Asked only once | Left of the bill |
|---|---|
| 0% | 3% |
| 20% | 22% |
| 45% | 47% |
| 70% | 73% |
| 90% | 92% |

The bill that remains is roughly the share of questions that never repeat. So an internal helpdesk with the same forty questions gains a lot. A research assistant gains nearly nothing. And be careful with averages from other companies, because this table is their traffic, not their skill.

### How much room does the cache need?

Memory is limited, so a cache throws something out. The usual rule is **LRU**, "least recently used": drop the entry that nobody has asked for longest. Python's `OrderedDict` remembers the order. `move_to_end(key)` marks an entry as just used, and `popitem(last=False)` removes the oldest.

<py-cell id="d1-lru" title="Exercise · a cache with limited room" uses="handbook,bm25,rag_bill">
<script type="text/x-python" data-part="starter">
from collections import OrderedDict

def hits_with_room(keys, room):
    store, hits = OrderedDict(), 0
    for key in keys:
        if key in store:
            hits += 1
            ____                                   # it was just used
        else:
            store[key] = True
            if ____:
                store.popitem(last=False)          # drop the one not used for longest
    return hits

keys = [clean(q["text"]) for q in WEEK]
for room in (5, 10, 20, 50, 100, 1000):
    print(f"room for {room:4}: {hits_with_room(keys, room)} hits")
</script>
<script type="text/x-python" data-part="solution">
from collections import OrderedDict

def hits_with_room(keys, room):
    store, hits = OrderedDict(), 0
    for key in keys:
        if key in store:
            hits += 1
            store.move_to_end(key)                                   # it was just used
        else:
            store[key] = True
            if len(store) > room:
                store.popitem(last=False)          # drop the one not used for longest
    return hits

keys = [clean(q["text"]) for q in WEEK]
for room in (5, 10, 20, 50, 100, 1000):
    print(f"room for {room:4}: {hits_with_room(keys, room)} hits")
</script>
<script type="text/x-python" data-part="check">
_h = hits_with_room(["a", "b", "a", "c", "a", "b"], 2)
assert _h != 1, "Room for 2, and the keys a b a c a b: when c arrives, a was just used, so b must go. You dropped a. Call store.move_to_end(key) on a hit."
assert _h == 2, f"With room for 2, the keys a b a c a b give 2 hits, both on a. Yours: {_h}. Drop an entry only when len(store) > room."
assert hits_with_room(["a", "b", "a", "b"], 2) == 2, "Two different keys fit into room for 2. Did you use >= and not >?"
assert hits_with_room(keys, 1000) == 541, "With enough room there are 541 hits."
</script>
<div data-hint>On a hit: <code>store.move_to_end(key)</code>.</div>
<div data-hint>Too full means more entries than room: <code>len(store) &gt; room</code>.</div>
</py-cell>

Room for 50 gives 500 of the 541 possible hits, although there are 459 different questions. The one-time questions pass through and never return. An answer is small, so in practice room is rarely the problem. How long you are *allowed* to keep it is.

### Where an embedding cache does pay

For questions it saved nothing. Documents are another matter, because there are many of them and the indexing job reads them all.

<py-cell id="d2-nightly" title="Exercise · the nightly job">
<script type="text/x-python" data-part="starter">
def month(chunks, tokens, price, changed=1.0, nights=30):
    """Dollars for 30 nights, when the share `changed` of the chunks must be embedded each night."""
    return ____

for name, price in (("small model", 0.02), ("large model", 0.13)):
    print(f"{name}: everything ${month(1_000_000, 500, price):,.0f}   only what changed ${month(1_000_000, 500, price, changed=0.01):,.2f}")
</script>
<script type="text/x-python" data-part="solution">
def month(chunks, tokens, price, changed=1.0, nights=30):
    """Dollars for 30 nights, when the share `changed` of the chunks must be embedded each night."""
    return chunks * tokens * changed * price / 1_000_000 * nights

for name, price in (("small model", 0.02), ("large model", 0.13)):
    print(f"{name}: everything ${month(1_000_000, 500, price):,.0f}   only what changed ${month(1_000_000, 500, price, changed=0.01):,.2f}")
</script>
<script type="text/x-python" data-part="check">
_m = month(1_000_000, 500, 0.02)
assert _m < 1e6, "The price is per MILLION tokens. Divide by 1,000,000."
assert _m != 10, "That is one night. Multiply by the number of nights."
assert abs(_m - 300) < 1e-6, f"500 million tokens a night at $0.02 a million are $10, and 30 nights are $300. Yours: {_m}."
assert abs(month(1_000_000, 500, 0.02, changed=0.01) - 3) < 1e-6, "With 1% changed it should be $3. Multiply by `changed`."
</script>
<div data-hint>Tokens a night: <code>chunks * tokens * changed</code>.</div>
<div data-hint>Then the price per token, and the nights.</div>
</py-cell>

A million chunks: $300 a month with the small model or $1,950 with the large one, against $3 and $19.50. The key is the text and the model name. Leave out the model name, and after a change of model the cache returns vectors of the old one. If both have the same length, nothing fails, and the search returns nonsense. That is the reason for LangChain's warning about the namespace. The repair is to put the model name into the key and to embed all the documents again, because an index that holds vectors of both models cannot be compared with any one question.

The cache holds only a hash and a vector, but a vector of 1,536 numbers takes 6 KB. For a million chunks that is 6 GB of storage to save $297 a month. Usually worth it, and worth computing.

<figure class="hand-note">
<svg viewBox="0 0 440 124" role="img" aria-label="Embedding cache. For questions it saves nothing. For a million chunks a night it turns 300 dollars a month into 3.">
  <text x="12" y="32" font-size="19">embedding cache</text>
  <text x="30" y="68" font-size="18">for questions</text>
  <text x="200" y="68" font-size="18">saves nothing</text>
  <text x="30" y="100" font-size="18">for documents</text>
  <text x="200" y="100" font-size="18">$300 a month becomes $3</text>
  <path class="ink hl" d="M198 107 Q294 114 392 106"/>
</svg>
</figure>

### Whose answer is it?

Two people with different rights ask the same question. In this lesson's design the search runs with the asker's filter, so the pages differ, and so does the key of the answer. That is one more reason to look after the search. The *search* cache, however, needs the rights or the group in its key, or it hands over the wrong list. [Access control](#/l/9-rag/access-control) builds and attacks such a cache.

Personal data has the same problem in time. When a customer must be forgotten, a stored answer that names them must go too. Because each entry lists its sources, you can find it. Give every entry a maximum age as well, as a net under everything else.

### Fifty at once

A popular page changes, its answers are invalid, and fifty people ask in the same second. All fifty miss, because nobody has finished yet, and you pay fifty times. This is a **cache stampede**. The usual cure is to let the first request do the work while the others wait for its result. In one process a lock per key is enough. Across servers you need a shared one. Our simulation handles one question at a time, so it cannot show this.

### Never store a failure as an answer

`cached` stores whatever `make` returns. If the model's reply was cut off, refused, or "I could not find that" because the search timed out, the mistake becomes permanent. Raise an exception in `make` for anything that is not a good answer, so that nothing is stored. An honest "the handbook does not say" is a good answer: its key holds the page versions, so a new page that changes the result also changes the key.

A bad reply that is already stored is served as long as questions lead to its key, so delete that entry. Its list of sources helps you find it.

### Trade-offs

| Choice | You gain | You give up |
|---|---|---|
| Answer cache after the search | No stale answers | The search is still paid, and waited for |
| Answer cache before the search | The whole chain, and time | Truth within the lifetime |
| Semantic cache | Hits on other wordings | Sometimes the answer to another question |
| Prompt cache at the provider | Cheaper repeated input, always correct | Nothing on the output. Needs a long, stable start |
| Fewer or shorter pages | 500 tokens of input a page: $1.00 per 1,000 questions | Maybe the page that held the answer |
| Smaller model | Most of the bill | Maybe quality |

They combine, and the savings do not add up. If the answer cache removes half of the calls, prompt caching can only save on the other half. Always measure the next lever with the previous one switched on.

### Common bugs

| Symptom | Usual cause | Check |
|---|---|---|
| Users see last week's rule | The key has no page version | Edit a page in a test and ask again |
| All answers are odd after a prompt change | The prompt version is not in the key | Change it in a test: every key must differ |
| Hit rate near zero | A clock, a user id or a parcel number in the key | Print ten keys and read them |
| Hit rate too good | The key forgets something | Test pairs that must differ: E41 and E17 |
| Empty searches run again each time | `if store.get(key)` | `key in store` |
| Search is nonsense after a model change | Old vectors under the same key | Model name in the key |
| One user sees another's answer | Rights missing in the search key | Two users, one question, in a test |
| The bill did not fall | The cached step was cheap | Compute the split first |

### Harder exercises

1. Write a rule that removes "My parcel is 40002." and nothing else. How far does the bill fall, and is `wrong` still 0?
2. Make the search cache finer. An edit to one page empties it completely today. What could you store so that fewer entries fall, and which mistake becomes possible? Hint: an edited page may now rank higher for a question that never found it.
3. Add a stampede to the simulation: ten copies of each question in the same hour, answers that finish one hour later. What does it cost without a lock?
4. Your product manager wants "a 60% hit rate". Write three sentences that propose a better goal.

### Interview questions

**Where would you put a cache in a RAG system?**
First I measure the cost of each step and how often questions repeat. Usually the answer model dominates, so I cache answers after the search, with the question, the page versions, the prompt version and the model in the key. Document embeddings are cached by text and model. Question embeddings hardly matter for cost.

**How do you invalidate cached answers when a document changes?**
I don't delete them. The version of each source is in the key, so an edit leads to a new key, and old entries age out. A deletion duty is different: there I find entries by their sources and remove them.

**The hit rate went from 50% to 95% after a release. Are you happy?**
Not yet. I look at which keys now collide. In this lesson, dropping numbers from the key did that, and 186 of 1,000 questions were answered from the wrong page.

**When is a cache before the search right?**
When speed matters more than being current, and somebody has agreed on a maximum age. Then the lifetime is that agreement.

**The embedding cache cost two weeks and the bill did not move. Why?**
Embedding a question was less than 0.01% of its cost. The cache pays in the indexing job, if that job embeds unchanged documents again.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What belongs in the key of a cached answer, and what does that save you from?

<div slot="answer">

The question, the pages with their versions, the prompt version and the model. An edit gives a new key, so no old answer is served and nobody has to delete entries at the right moment.

</div>
</recall-q>
<recall-q id="r2">

How is the cost of one question split in this lesson, and which cache moved the bill?

<div slot="answer">

About 91% for the answer, 9% for reranking, almost nothing for the embedding. The answer cache brought the week from $5.38 to $2.66. The embedding cache for questions saved nothing visible.

</div>
</recall-q>
<recall-q id="r3">

An answer cache before the search, with entries that live for ever, cost $2.59 against $2.66. Why is it still the worse choice here?

<div slot="answer">

It served 140 answers from pages that had changed. A lifetime of 24 hours left 25 of them, and cost more: $2.89.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-pricing,openai-pricing,voyage-pricing,langchain-embedding-cache,anthropic-prompt-caching"></res-list>
