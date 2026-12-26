---
id: 9-rag/long-context-and-caching
title: RAG today 3: long context and prompt caching
build: Put the whole handbook in the prompt, mark it for the cache, and compute what one question costs next to a search. Then find the size and the traffic at which the answer turns around.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["token-pricing", "context-window", "stateless-api"]
widget: long-context-and-caching
sources:
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - Anthropic, Context windows | https://platform.claude.com/docs/en/build-with-claude/context-windows | opened 2026-12-26
  - Anthropic, Introducing Contextual Retrieval | https://www.anthropic.com/engineering/contextual-retrieval | 2024-09-19
  - OpenAI, Prompt caching | https://developers.openai.com/api/docs/guides/prompt-caching | opened 2026-12-26
  - OpenAI, Pricing | https://developers.openai.com/api/docs/pricing | opened 2026-12-26
---

You have built search, chunks and an index. Here is the plan without any of them: paste every page into the prompt, every time. It sounds wasteful, and for years it was. Then providers began to sell repeated input at a small fraction of its price. In this lesson you build that request, work out the cost of one question, and find where the plan stops making sense.

### What runs on this page

- **No request is sent and no model runs.** `Meter` is a small simulation of Anthropic's published cache rules. It returns counts under the names that the real API uses. No caching request was sent, so we have not compared them with a real response.
- **Prices are real**, read on 26 December 2026. Unless we say otherwise they are those of Claude Sonnet 5.6.
- **Token counts are estimates**: characters divided by 4. The texts are the 25 short pages of the invented company Brindle Lockers.
- **So this page measures cost, not quality.** What it can say about the answers comes from other lessons, and is marked.

## Predict

A colleague asks "How do I get my money back?" You can send one of two prompts to the model:

- **Search**: the rules, the 3 best pages and the question. 268 tokens at the full input price.
- **Everything**: the rules and all 25 pages, 1,761 tokens, which are already in the provider's cache. Cached tokens cost one twentieth of the full price. Then the question, about 10 tokens at the full price.

<predict-q id="p-cheaper" kind="choice">

Whose input is cheaper?

- Search, because it sends far fewer tokens
- <span data-correct>Everything, by more than half</span>
- They cost about the same

<div slot="reveal">

**Everything.** 1,761 ÷ 20 = 88. So the cached handbook costs as much as 88 fresh tokens, plus 10 for the question: 98 against 268.

Two conditions hide in the word "already". Somebody paid to put the pages into the cache, and the question came before they expired.

</div>
</predict-q>

## Play

The curve is the border. On its left and above it, sending everything has the cheaper input. The dot is your system.

1. Start with the handbook at 60 questions an hour. Then lower the traffic until the verdict changes.
2. Set the lifetime to **1 hour**. Where does the border go?
3. Move the size to about 5,000 tokens, then to 10,000. Can more traffic save you now?
4. Choose **Claude Haiku 5.5** and move the size past 100,000. Watch the price.

<whole-or-search id="ws"></whole-or-search>

The player sends six questions to your system, one after the other, at random moments.

<flow-player flow="six-questions" input-from="#ws" title="Six questions, and the state of the cache"></flow-player>

## The idea

A request to a model is [[stateless]]: the provider remembers nothing, so you send the pages again with every question. [[Prompt caching|prompt-caching]] does not change that. You still send everything. But when the *start* of your request is exactly the same as a recent one, the provider reuses its work and bills those tokens at the **read** price. The [caching lesson](#/l/12-production/prompt-and-semantic-caching) builds this mechanism. Here you use it to replace a search.

<catch-up id="token-pricing">

In this lesson, per million tokens: fresh input $2, writing to the cache $2.50, reading from it $0.10, output $10.

</catch-up>

There are three prices for the same token, and which one you pay depends on **when the previous question came**:

<figure class="hand-note">
<svg viewBox="0 0 470 176" role="img" aria-label="A library token costs 2.50 dollars per million when it is written, because the last question was more than five minutes ago, and 0.10 dollars when it is read, because the last question was less than five minutes ago. That is a factor of 25.">
  <text x="12" y="34" font-size="20">last question over 5 min ago</text>
  <text x="318" y="34" font-size="20">write: $2.50</text>
  <text x="12" y="80" font-size="20">last question under 5 min ago</text>
  <text x="318" y="80" font-size="20">read: $0.10</text>
  <path class="ink hl" d="M314 89 Q366 95 424 88"/>
  <path class="ink" d="M436 32 Q458 54 438 76"/>
  <text x="12" y="126" font-size="18">same pages, same question, 25 times the price</text>
  <text x="12" y="156" font-size="16" class="soft">a read starts the 5 minutes again, for free</text>
</svg>
</figure>

So a cached library is like a taxi with its engine running. It is cheap if somebody gets in every few minutes. The comparison stops at the end of the wait: a taxi charges you for waiting, and Anthropic's cache does not. You pay at the next question, by writing it all again.

What do you gain besides price? **There is no search that can miss.** Our keyword search puts a right page among its top 3 for 25 of the 30 handbook questions. With all the pages in the prompt it is there for 30 of 30, by construction. There is no index to build and none to keep [in sync](#/l/9-rag/keeping-an-index-in-sync).

What do you give up? The model must now find the right page among all of them.

<predict-q id="p-grow" kind="number" answer="20" tolerance="0.5">

Traffic is steady, so nearly every question reads from the cache at one twentieth of the input price. How many times larger than the search results may the library be, before it costs more?

<div slot="reveal">

**20 times.** A search that sends 258 fresh tokens of rules and pages ties with a library of about 5,160 tokens. For a handbook of pages like ours that is about 75 pages. The factor is simply the input price divided by the read price, so it changes with the model and the year. The ratio is what to remember.

</div>
</predict-q>

## Code along

Already loaded: `DOCS`, the 25 pages. `page(doc)` gives a page's text with its id and date. `RULES` is the system prompt. `Meter().send(request, minute)` returns the usage.

### Step 1: a request whose start never changes

The library goes first, the question last. `cache_control` on a block tells Anthropic's API: store everything up to here. This place is the [[cache breakpoint|cache-breakpoint]], and a request may have at most 4.

A database returns rows in any order it likes. Your prompt must not.

<py-cell id="s1-build" title="Step 1 · the whole handbook in one request" uses="handbook,bm25,whole_corpus">
<script type="text/x-python" data-part="starter">
def build_request(docs, question):
    library = [text_block(page(doc)) for doc in ____]        # the same order, whatever order docs has
    ____["cache_control"] = {"type": "ephemeral"}            # one breakpoint, after the last page
    return {"model": "claude-sonnet-5-6", "max_tokens": 300,
            "system": [text_block(RULES)] + library,
            "messages": [{"role": "user", "content": question}]}

meter = Meter()
print("first :", meter.send(build_request(DOCS, "How do I get my money back?"), minute=0))
print("second:", meter.send(build_request(DOCS[::-1], "Who is on call?"), minute=2))      # docs in another order
</script>
<script type="text/x-python" data-part="solution">
def build_request(docs, question):
    library = [text_block(page(doc)) for doc in sorted(docs, key=lambda doc: doc["id"])]
    library[-1]["cache_control"] = {"type": "ephemeral"}     # one breakpoint, after the last page
    return {"model": "claude-sonnet-5-6", "max_tokens": 300,
            "system": [text_block(RULES)] + library,
            "messages": [{"role": "user", "content": question}]}

meter = Meter()
print("first :", meter.send(build_request(DOCS, "How do I get my money back?"), minute=0))
print("second:", meter.send(build_request(DOCS[::-1], "Who is on call?"), minute=2))      # docs in another order
</script>
<script type="text/x-python" data-part="check">
_a, _b = build_request(DOCS, "one"), build_request(DOCS[::-1], "two")
_marks = [n for n, b in enumerate(_a["system"]) if "cache_control" in b]
assert [b["text"] for b in _a["system"]] == [b["text"] for b in _b["system"]], "The same pages in another order gave another prompt, so the second question cannot read the cache. Sort them by something that never changes: sorted(docs, key=lambda doc: doc['id'])."
assert len(_a["system"]) == 26, f"Expected the rules and 25 pages. Your system prompt has {len(_a['system'])} blocks."
assert _marks == [25], f"The breakpoint belongs on the last page only: library[-1]. Yours is on block(s) {_marks}. A block after the breakpoint is never cached."
_m = Meter(); _m.send(_a, 0)
assert _m.send(_b, 1)["cache_read_input_tokens"] == WHOLE, "The second question should read the rules and all pages from the cache."
</script>
<div data-hint>Dictionaries cannot be sorted directly. Give <code>sorted</code> a <code>key</code>: the page's <code>"id"</code>.</div>
<div data-hint>The last item of a list is <code>library[-1]</code>.</div>
</py-cell>

The first question *writes* 1,761 tokens and the second *reads* 1,761. Only the question itself is fresh. If you forget the sorting, nothing fails: you get right answers and a bill 25 times higher for the library.

### Step 2: from usage to dollars

The API reports three input counts, and they do not overlap. `input_tokens` is only what comes *after* the last breakpoint. Many dashboards show just that number, and then the library looks free.

<py-cell id="s2-cost" title="Step 2 · what 30 questions cost" uses="handbook,bm25,whole_corpus" needs="s1-build">
<script type="text/x-python" data-part="starter">
def cost(usage, price=PRICE):
    # price has: "input", "write_5m", "read", "output", in dollars per million tokens
    return (usage["cache_read_input_tokens"] * ____
            + usage["cache_creation_input_tokens"] * ____
            + usage["input_tokens"] * ____
            + usage["output_tokens"] * price["output"]) / 1_000_000

def not_marked(question):
    request = build_request(DOCS, question)
    del request["system"][-1]["cache_control"]
    return request

ways = {"search, 3 pages": search_request, "everything, no cache": not_marked,
        "everything, cached": lambda question: build_request(DOCS, question)}
print("cost per million questions like these, one a minute")
for name, make in ways.items():
    meter = Meter()
    total = sum(cost(meter.send(make(q["text"]), minute)) for minute, q in enumerate(QUESTIONS))
    print(f"  {name:22} {dollars(total / len(QUESTIONS))}")
</script>
<script type="text/x-python" data-part="solution">
def cost(usage, price=PRICE):
    # price has: "input", "write_5m", "read", "output", in dollars per million tokens
    return (usage["cache_read_input_tokens"] * price["read"]
            + usage["cache_creation_input_tokens"] * price["write_5m"]
            + usage["input_tokens"] * price["input"]
            + usage["output_tokens"] * price["output"]) / 1_000_000

def not_marked(question):
    request = build_request(DOCS, question)
    del request["system"][-1]["cache_control"]
    return request

ways = {"search, 3 pages": search_request, "everything, no cache": not_marked,
        "everything, cached": lambda question: build_request(DOCS, question)}
print("cost per million questions like these, one a minute")
for name, make in ways.items():
    meter = Meter()
    total = sum(cost(meter.send(make(q["text"]), minute)) for minute, q in enumerate(QUESTIONS))
    print(f"  {name:22} {dollars(total / len(QUESTIONS))}")
</script>
<script type="text/x-python" data-part="check">
def _u(r=0, w=0, i=0, o=0):
    return {"cache_read_input_tokens": r, "cache_creation_input_tokens": w, "input_tokens": i, "output_tokens": o}
_million = 1_000_000
assert abs(cost(_u(r=_million)) - 0.10) < 1e-9, f"A million tokens read from the cache cost $0.10. Yours: ${cost(_u(r=_million)):.2f}. Use price['read']."
assert abs(cost(_u(w=_million)) - 2.50) < 1e-9, f"A million tokens written to the cache cost $2.50, more than fresh input. Yours: ${cost(_u(w=_million)):.2f}. Use price['write_5m']."
assert abs(cost(_u(i=_million)) - 2.00) < 1e-9, f"A million fresh tokens cost $2. Yours: ${cost(_u(i=_million)):.2f}. Use price['input']."
assert abs(cost(_u(i=_million), PRICES["Claude Opus 5.6"]) - 4.00) < 1e-9, "Use the argument price, not fixed numbers: another model has other prices."
</script>
<div data-hint>Match the names: <em>read</em> with <code>price["read"]</code>, <em>creation</em> with the write price.</div>
<div data-hint><code>price["read"]</code>, <code>price["write_5m"]</code>, <code>price["input"]</code></div>
</py-cell>

| Per million questions | Input and output |
|---|---|
| Search, 3 pages | $1,137 |
| Everything, no cache | $4,143 |
| Everything, cached | **$938** |

Each includes $600 for an answer of 60 tokens, which we assumed. The cached library costs less than a search, and a quarter of what it costs unmarked.

### Step 3: the traffic decides

One question a minute was kind. Real questions come at random. If they come at a steady average rate, the share that finds the cache alive is `warm_share(per_hour, lifetime)`: 92% at 30 an hour, 34% at 5 an hour. (Go deeper derives it.)

<py-cell id="s3-traffic" title="Step 3 · the average price of a library token" uses="handbook,bm25,whole_corpus">
<script type="text/x-python" data-part="starter">
def token_price(per_hour, lifetime=5, price=PRICE):
    """Dollars per million library tokens, averaged over warm and cold questions."""
    warm = warm_share(per_hour, lifetime)
    write = price["write_5m"] if lifetime == 5 else price["write_1h"]
    return ____

def whole_cost(size, per_hour, lifetime=5):
    return (size * token_price(per_hour, lifetime) + QUESTION * PRICE["input"]) / 1_000_000

print("input for a million questions. Search:", dollars(search_cost()))
print("questions an hour   warm   5 minutes   1 hour")
for per_hour in (5, 15, 30, 60, 120):
    print(f"{per_hour:17} {warm_share(per_hour):6.0%} {dollars(whole_cost(WHOLE, per_hour)):>11} {dollars(whole_cost(WHOLE, per_hour, 60)):>8}")
</script>
<script type="text/x-python" data-part="solution">
def token_price(per_hour, lifetime=5, price=PRICE):
    """Dollars per million library tokens, averaged over warm and cold questions."""
    warm = warm_share(per_hour, lifetime)
    write = price["write_5m"] if lifetime == 5 else price["write_1h"]
    return warm * price["read"] + (1 - warm) * write

def whole_cost(size, per_hour, lifetime=5):
    return (size * token_price(per_hour, lifetime) + QUESTION * PRICE["input"]) / 1_000_000

print("input for a million questions. Search:", dollars(search_cost()))
print("questions an hour   warm   5 minutes   1 hour")
for per_hour in (5, 15, 30, 60, 120):
    print(f"{per_hour:17} {warm_share(per_hour):6.0%} {dollars(whole_cost(WHOLE, per_hour)):>11} {dollars(whole_cost(WHOLE, per_hour, 60)):>8}")
</script>
<script type="text/x-python" data-part="check">
assert abs(token_price(100000) - 0.10) < 1e-6, f"With endless traffic every question reads: $0.10. Yours: ${token_price(100000):.2f}. The warm share goes with the read price."
assert token_price(0.0001) > 2.4, f"With almost no traffic every question writes: about $2.50. Yours: ${token_price(0.0001):.2f}. A cold question pays the write price, not the input price and not zero."
assert abs(token_price(30) - 0.297) < 0.001, f"At 30 questions an hour the average is $0.297. Yours: ${token_price(30):.3f}. Weigh both: warm * read + (1 - warm) * write."
assert abs(token_price(3, 60) - 0.294) < 0.001, "With a lifetime of 60 minutes use the variable write, which is then the 1-hour price."
</script>
<div data-hint>An average of two prices. The share <code>warm</code> pays one, the share <code>1 - warm</code> pays the other.</div>
<div data-hint><code>warm * price["read"] + (1 - warm) * write</code></div>
</py-cell>

| Questions an hour | Warm | 5 minutes | 1 hour | Search |
|---|---|---|---|---|
| 5 | 34% | $2,983 | $243 | $537 |
| 15 | 71% | $1,408 | $197 | $537 |
| 30 | 92% | $544 | $197 | $537 |
| 60 | 99% | $225 | $197 | $537 |

At 30 an hour, 92% of the questions are warm, and it is still a draw. The 8% that write cost 25 times as much, so they are most of the bill. The longer lifetime costs more per write ($4 instead of $2.50) and moves the border from 30 questions an hour to 3.

### Step 4: somebody edits a page

A cache entry is a match of the whole start. Change one page and every entry whose start contains it is useless. In our story three pages change several times a day: `deploy`, `incident-levels` and `on-call`. `OFTEN` holds these ids. Put them last, and give the calm pages a breakpoint of their own.

<py-cell id="s4-edits" title="Step 4 · calm pages first" uses="handbook,bm25,whole_corpus" needs="s1-build">
<script type="text/x-python" data-part="starter">
def build_in_two(docs, question):
    calm = [doc for doc in docs if ____]
    busy = [doc for doc in docs if doc["id"] in OFTEN]
    request = build_request(calm, question)                  # its last calm page has a breakpoint
    more = [text_block(page(doc)) for doc in sorted(busy, key=lambda doc: doc["id"])]
    ____ = {"type": "ephemeral"}                             # the second breakpoint
    request["system"] += more
    return request

edited = [{**doc, "text": doc["text"] + " New number."} if doc["id"] == "on-call" else doc for doc in DOCS]
for name, build in (("one breakpoint ", build_request), ("two breakpoints", build_in_two)):
    meter = Meter()
    meter.send(build(DOCS, "Who is on call?"), 0)
    usage = meter.send(build(edited, "Who is on call?"), 1)
    print(name, "after the edit: read", usage["cache_read_input_tokens"], " written", usage["cache_creation_input_tokens"])
</script>
<script type="text/x-python" data-part="solution">
def build_in_two(docs, question):
    calm = [doc for doc in docs if doc["id"] not in OFTEN]
    busy = [doc for doc in docs if doc["id"] in OFTEN]
    request = build_request(calm, question)                  # its last calm page has a breakpoint
    more = [text_block(page(doc)) for doc in sorted(busy, key=lambda doc: doc["id"])]
    more[-1]["cache_control"] = {"type": "ephemeral"}        # the second breakpoint
    request["system"] += more
    return request

edited = [{**doc, "text": doc["text"] + " New number."} if doc["id"] == "on-call" else doc for doc in DOCS]
for name, build in (("one breakpoint ", build_request), ("two breakpoints", build_in_two)):
    meter = Meter()
    meter.send(build(DOCS, "Who is on call?"), 0)
    usage = meter.send(build(edited, "Who is on call?"), 1)
    print(name, "after the edit: read", usage["cache_read_input_tokens"], " written", usage["cache_creation_input_tokens"])
</script>
<script type="text/x-python" data-part="check">
_r = build_in_two(DOCS, "q")
_marks = [n for n, b in enumerate(_r["system"]) if "cache_control" in b]
assert len(_r["system"]) == 26, f"Every page once, and the rules: 26 blocks. Yours: {len(_r['system'])}. Is a page in both lists, or in neither? calm is every page whose id is not in OFTEN."
assert _marks == [22, 25], f"Two breakpoints are needed: after the last calm page (block 22) and after the last busy one (block 25). Yours: {_marks}. The second goes on more[-1]['cache_control']."
_m = Meter(); _m.send(_r, 0)
_new = [{**d, "text": d["text"] + " x"} if d["id"] == "deploy" else d for d in DOCS]
_u = _m.send(build_in_two(_new, "q"), 1)
assert _u["cache_read_input_tokens"] == 1560, f"After an edit of a busy page the 1,560 tokens before it should still be read. Yours: {_u['cache_read_input_tokens']}."
</script>
<div data-hint>The opposite of the line below it.</div>
<div data-hint><code>more[-1]["cache_control"]</code>. Without it the busy pages are never cached.</div>
</py-cell>

One breakpoint: read 0, written 1,764. Two breakpoints: read 1,560, written 204. For our handbook that is a fraction of a cent. For a library of 400,000 tokens one careless edit costs $1.00, at the write price of $2.50 per million, and 50 edits a day cost $50.

Order alone would not have helped. An entry exists only where a breakpoint was.

<figure class="hand-note">
<svg viewBox="0 0 470 164" role="img" aria-label="The prompt in three parts: calm pages, a breakpoint, busy pages, a second breakpoint, the question. After an edit of a busy page the calm pages are read and the busy pages are written again.">
  <path class="ink" d="M10 34 L240 34 L240 76 L10 76 Z M254 34 L356 34 L356 76 L254 76 Z"/>
  <path class="ink hl" d="M247 22 L247 90 M363 22 L363 90"/>
  <text x="24" y="62" font-size="19">rules + calm pages</text>
  <text x="264" y="62" font-size="19">busy ones</text>
  <text x="376" y="62" font-size="19">question</text>
  <text x="24" y="104" font-size="18">read: 1,560</text>
  <text x="256" y="104" font-size="18">written: 204</text>
  <text x="10" y="144" font-size="18" class="soft">a busy page was edited. only its part is paid again</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: the helpful order.** A teammate has read that models find things better when they are in a good place. So they sort the 25 pages for each question, the most relevant first. The breakpoint stays after the last page. One question a minute.

<predict-q id="b1-p" kind="number" answer="0">

30 questions, all with the same 25 pages. How many of them read anything from the cache?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · best page first" uses="handbook,bm25,whole_corpus">
<script type="text/x-python" data-part="starter">
def helpful(question):
    request = build_request(DOCS, question)
    library = [text_block(page(doc)) for doc in ranked(question)]      # best page for this question first
    library[-1]["cache_control"] = {"type": "ephemeral"}
    request["system"] = [text_block(RULES)] + library
    return request

for name, make in (("fixed order  ", lambda q: build_request(DOCS, q)), ("helpful order", helpful)):
    meter = Meter()
    used = [meter.send(make(q["text"]), minute) for minute, q in enumerate(QUESTIONS)]
    reads = sum(u["cache_read_input_tokens"] > 0 for u in used)
    print(name, " questions that read:", reads, "of 30.  per million:", dollars(sum(map(cost, used)) / 30))
</script>
</py-cell>

<div slot="why">

**None.** Each question makes a new order, so each start is new. Every request writes 1,761 tokens that nobody ever reads, and costs $5,023 per million questions. That is more than the $4,143 without any cache, because writing is dearer than plain input.

The page order is now part of your price. If the best page must stand out, say so *after* the breakpoint: "Look first at refund-policy." A few fresh tokens do the same job.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: two percent more text.** Your library has 99,000 tokens. You use Claude Haiku 5.5, traffic is heavy, and nearly everything is read from the cache. A colleague adds a few pages. Now it has 101,000.

<predict-q id="b2-p" kind="number" answer="5" tolerance="0.3">

How many times more does the input of a question cost now?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · over the edge" uses="handbook,bm25,whole_corpus">
<script type="text/x-python" data-part="starter">
def haiku(size):
    over = size + QUESTION > 100_000                     # the whole prompt counts, cached tokens too
    return PRICES["Claude Haiku 5.5, over 100,000 tokens" if over else "Claude Haiku 5.5"]

print("search:", dollars(search_cost(haiku(0))))
for size in (50_000, 99_000, 101_000, 200_000):
    print(f"{size:8,} tokens: {dollars(whole_cost(size, 600, price=haiku(size)))}")
</script>
</py-cell>

<div slot="why">

**5.1 times**: from $991 to $5,055 per million questions. Haiku 5.5 has a second price list for prompts over 100,000 tokens, five times higher. Cached tokens count towards the length. OpenAI has such an edge at 272,000 tokens on some models.

A library grows by a page at a time, and nobody deploys anything. So the size is a number to put an alert on. A search keeps sending three pages however large the library gets.

</div>
</break-it>

## In real models

What lasts:

- **Repeated input is cheap, and its price depends on traffic.** Compare per question, with your own questions per hour.
- **The library may be as many times larger than the search results as fresh input is dearer than cached input**, as long as nearly every question is warm.
- **A stable order, stable text, and what changes goes last.**
- **It fits is not the same as it is used well.** More on that below.

<right-now checked="2026-12-26">

**Prices per million input tokens**, read on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| | Fresh | Write | Read | Fresh ÷ read |
|---|---|---|---|---|
| Claude Sonnet 5.6 | $2 | $2.50 for 5 minutes, $4 for 1 hour | $0.10 | 20 |
| Claude Fable 5.2 | $8 | $10, $16 | $0.20 | 40 |
| Claude Haiku 5.5, up to 100,000 tokens | $0.10 | $0.125, $0.20 | $0.01 | 10 |
| Claude Haiku 5.5, over 100,000 tokens | $0.50 | $0.625, $1 | $0.05 | 10 |
| GPT-6.2 Sol, up to 272,000 tokens | $2 | $2.50 for at least 30 minutes, $5 for 12 hours | $0.10 | 20 |
| GPT-6.2 Sol, over 272,000 tokens | $4 | $5, $10 | $0.20 | 20 |

- **How much fits.** Most Claude models have a window of 1 million tokens. Apart from Haiku 5.5, models from 4.6 on have one price for all of it: "A 900k-token request is billed at the same per-token rate as a 9k-token request."
- **A vendor's rule of thumb.** Anthropic wrote in September 2024: below 200,000 tokens, "about 500 pages of material", you can put the whole knowledge base in the prompt, "with no need for RAG or similar methods". That is a statement about what works, and by our arithmetic not about what is cheapest: 200,000 tokens read at $0.10 are 2 cents a question.
- **The same vendor's warning.** "As token count grows, accuracy and recall degrade, a phenomenon known as *context rot*."

Sources: [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [Anthropic: prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [Anthropic: context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows) · [Anthropic: contextual retrieval](https://www.anthropic.com/engineering/contextual-retrieval) · [OpenAI: pricing](https://developers.openai.com/api/docs/pricing) · [OpenAI: prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching)

</right-now>

### Is the answer as good?

We did not measure that here. Two results from this course say what to expect:

- In [prompting long documents](#/l/8-building/prompting-long-documents), one small model answered 23 or 24 of 24 questions right with 20 short notes in the prompt, wherever the right note was. An even smaller model fell from 15 to 1 as the note moved to the end. So "the model finds it" is a property of the model, and has to be tested.
- Both refund policies of the handbook, the old and the new, are now in *every* prompt. A search might leave the old one out. [Stale documents](#/l/9-rag/stale-documents) are not solved by a big window.

[Which one, when](#/l/9-rag/rag-or-not) puts the 30 handbook questions to one small model in several ways. With all pages in the prompt it gave 18 right answers, 11 wrong ones and 1 refusal. With three searched pages it gave 12 right, 6 wrong and 12 refusals. A larger model may give another picture.

**What to do on Monday.** Count the tokens of your document set. If it is below about 20 times your search results, and questions come all day, try the version without a search first. It is an afternoon of work, and the baseline that any index has to beat.

## Go deeper

### Where the warm share comes from

Take 12 questions an hour, one every 5 minutes on average. The cache lives for 5 minutes. A first guess is that nearly all questions are warm. It is 63%.

Questions that come independently have gaps of very different lengths: many short ones and a few long ones. Cut the hour into tiny slices. In a slice of length *d* a question arrives with probability *r·d*, where *r* is the rate. The chance that nothing comes during the whole lifetime *L* is (1 − *r·d*) multiplied by itself *L/d* times. As the slices shrink this becomes

$$P(\text{cold}) = e^{-rL}$$

With *r* = 12 an hour and *L* = 1/12 of an hour, *rL* = 1 and *e*⁻¹ = 0.37. So 37% are cold. At 30 an hour *rL* = 2.5 and 8% are cold.

<py-cell id="d0-warm" title="Try it · count warm questions, and compare" uses="handbook,bm25,whole_corpus">
<script type="text/x-python" data-part="starter">
for per_hour in (6, 12, 30, 60):
    times = arrivals(per_hour, 5000)
    warm = sum(later - earlier < 5 for earlier, later in zip(times, times[1:]))
    print(f"{per_hour:3} an hour: counted {warm / 4999:.3f}   formula {warm_share(per_hour):.3f}")
</script>
</py-cell>

The formula assumes one steady rate. Real traffic has nights and lunch breaks. Compute the hours separately, or better, take the counts from your logs. The first question of each morning is always cold.

### Which lifetime, or none?

<py-cell id="d1-choose" title="Exercise · the cheapest input" uses="handbook,bm25,whole_corpus">
<script type="text/x-python" data-part="starter">
def choose(size, per_hour):
    """"search", "5 minutes" or "1 hour": the cheapest input for a library of this size."""
    options = {"search": search_cost(), "5 minutes": ____, "1 hour": ____}
    return min(options, key=____)

rates = (1, 3, 5, 10, 60, 300)
print("tokens  " + "".join(f"{r:>11}" for r in rates), " questions an hour")
for size in (1761, 3500, 5000, 5500):
    print(f"{size:6}  " + "".join(f"{choose(size, r):>11}" for r in rates))
</script>
<script type="text/x-python" data-part="solution">
def choose(size, per_hour):
    """"search", "5 minutes" or "1 hour": the cheapest input for a library of this size."""
    options = {"search": search_cost(), "5 minutes": whole_cost(size, per_hour), "1 hour": whole_cost(size, per_hour, 60)}
    return min(options, key=options.get)

rates = (1, 3, 5, 10, 60, 300)
print("tokens  " + "".join(f"{r:>11}" for r in rates), " questions an hour")
for size in (1761, 3500, 5000, 5500):
    print(f"{size:6}  " + "".join(f"{choose(size, r):>11}" for r in rates))
</script>
<script type="text/x-python" data-part="check">
assert choose(1761, 1) in ("search", "5 minutes", "1 hour"), f"Return the name of the option. Yours returned {choose(1761, 1)!r}. min over a dictionary needs key=options.get."
assert choose(1761, 1) == "search", f"At one question an hour both caches are mostly cold, and the search costs least. Yours: {choose(1761, 1)}. Did you take the smallest cost?"
assert choose(1761, 10) == "1 hour", f"At 10 an hour the 1-hour cache is nearly always warm. Yours: {choose(1761, 10)}. The third argument of whole_cost is the lifetime in minutes: 60."
assert choose(9000, 5000) == "search", "9,000 tokens are more than 20 times the search results, so no traffic makes the library cheaper."
</script>
<div data-hint><code>whole_cost(size, per_hour)</code> uses 5 minutes. The lifetime is its third argument, in minutes.</div>
<div data-hint><code>min(options, key=options.get)</code> returns the name with the smallest value.</div>
</py-cell>

In this table the 5-minute cache never wins. When questions arrive at a steady average rate, the dearer write pays for itself as soon as it prevents a second cold start. Five minutes is right for *bursts*: one person asks six things in ten minutes and then nobody for a day.

<figure class="hand-note">
<svg viewBox="0 0 470 150" role="img" aria-label="Two time lines. Steady questions with gaps longer than five minutes: the one-hour cache is right. Six questions close together and then nothing: the five-minute cache is right.">
  <path class="ink" d="M10 44 L300 44 M10 104 L300 104"/>
  <path class="ink hl" d="M30 34 L30 54 M94 34 L94 54 M150 34 L150 54 M222 34 L222 54 M280 34 L280 54"/>
  <path class="ink hl" d="M30 94 L30 114 M40 94 L40 114 M48 94 L48 114 M60 94 L60 114 M68 94 L68 114 M80 94 L80 114"/>
  <text x="10" y="22" font-size="17" class="soft">a few questions an hour, all day</text>
  <text x="320" y="51" font-size="20">1 hour</text>
  <text x="320" y="111" font-size="20">5 minutes</text>
  <text x="10" y="140" font-size="17" class="soft">one burst, then silence</text>
</svg>
</figure>

You can also keep the cache alive by hand. Anthropic documents a request with `max_tokens: 0` that writes the cache and generates nothing, and says to send one at least every 5 minutes for the short lifetime. For a library of 500,000 tokens that is 288 reads a day of 5 cents each, $14.40. With the 1-hour lifetime 24 a day would be just too few, so say 30: $1.50. It also spares the first user of the morning the slow request.

### Not everybody may read everything

A search can [filter by permission](#/l/9-rag/access-control). A cached library cannot: whoever asks, all of it is in the prompt. So people with different rights need different libraries, and each has its own cache and its own, smaller traffic.

<py-cell id="d2-groups" title="Exercise · groups with their own pages" uses="handbook,bm25,whole_corpus">
<script type="text/x-python" data-part="starter">
def group_cost(shared, private, per_hour, groups):
    """Input per question. `shared` tokens are the same for all and come first, with their own breakpoint.
    `private` tokens differ for each group. Every group gets the same part of the questions."""
    everyone = shared * token_price(____)
    own = private * token_price(____)
    return (everyone + own + QUESTION * PRICE["input"]) / 1_000_000

for groups in (1, 4, 10):
    print(f"{groups:2} groups: all private {dollars(group_cost(0, 20_000, 60, groups)):>8}   "
          f"15,000 shared first {dollars(group_cost(15_000, 5_000, 60, groups)):>8}")
</script>
<script type="text/x-python" data-part="solution">
def group_cost(shared, private, per_hour, groups):
    """Input per question. `shared` tokens are the same for all and come first, with their own breakpoint.
    `private` tokens differ for each group. Every group gets the same part of the questions."""
    everyone = shared * token_price(per_hour)
    own = private * token_price(per_hour / groups)
    return (everyone + own + QUESTION * PRICE["input"]) / 1_000_000

for groups in (1, 4, 10):
    print(f"{groups:2} groups: all private {dollars(group_cost(0, 20_000, 60, groups)):>8}   "
          f"15,000 shared first {dollars(group_cost(15_000, 5_000, 60, groups)):>8}")
</script>
<script type="text/x-python" data-part="check">
_one, _ten = group_cost(0, 20_000, 60, 1), group_cost(0, 20_000, 60, 10)
assert _ten > _one * 5, f"With 10 groups each private library sees a tenth of the questions and is mostly cold. Yours: {dollars(_one)} for 1 group, {dollars(_ten)} for 10. Use per_hour / groups for the private part."
assert abs(group_cost(20_000, 0, 60, 10) - group_cost(20_000, 0, 60, 1)) < 1e-12, "The shared part is read by everybody, so the number of groups must not change its price: token_price(per_hour)."
assert abs(_ten * 1_000_000 - 31134) < 5, f"Ten groups, all private, should cost $31,134 per million questions. Yours: {dollars(_ten)}."
</script>
<div data-hint>What counts is how often a question comes that has the same start.</div>
<div data-hint>All questions for the shared part, <code>per_hour / groups</code> for the private part.</div>
</py-cell>

$2,344 for one group and $31,134 for ten, with the same number of questions. If 15,000 of the 20,000 tokens are the same for all, putting those shared pages first brings the $31,134 down to $9,542. If rights differ from person to person, the plan is finished, and search wins. Never try to fix this with a sentence such as "do not reveal the salary page to interns". What is in the prompt can come out.

The same is true for a [poisoned page](#/l/9-rag/injection-through-documents). A search shows it only for questions near it. Here it is present in every request.

### Common bugs

| What you see | Likely cause |
|---|---|
| Read tokens are always 0 | Something in the start changes: page order, "today is…", a user's name, a random id |
| Read and write are both 0 | The start is below the minimum, 512 tokens on current Claude models. No error is returned |
| Fine in the test, dear in production at night | The test sent one question after the other. Real gaps are longer than the lifetime |
| Cost jumps after each release | A changed rule or tool stands before the library, so all of it is written again |
| Cost jumps on no particular day | The library crossed a price edge, such as 100,000 tokens |
| A page is edited and the answers stay old | Not the cache: a changed text can never match. Your program built the library once, at start-up |

### Interview questions

**When would you skip RAG?** When the document set is small against the read discount, questions are frequent enough to keep the cache warm, everybody may read everything, and a test shows that the model finds the facts. Then there is no retrieval to fail and no index to maintain.

**Cache hits are at 92% and the bill has not dropped. Why?** The 8% that miss pay 25 times the read price on our model. 0.92 × 0.10 + 0.08 × 2.50 = $0.29 per million tokens, about three times the read price. Look at the cost, not at the hit rate.

**Someone wants to rank the pages by relevance and still cache. What do you say?** A new order is a new start, so nothing is reused. Keep the order fixed, and put a short hint with the names of the best pages after the breakpoint.

**How does your plan fail as the company grows?** In four ways: the size passes the break-even, a price edge or the window; rights split the traffic; edits come more often; and accuracy may drop as the input grows. All four can be put on a dashboard.

### Harder exercises

1. Add the output to `choose`, with 60 and then 600 tokens. Does the choice change? How much of the bill is still about the library?
2. Give `Meter` a day with 100 questions between 9:00 and 17:00 and none at night. Compare its average with `warm_share`.
3. Combine both plans: a library of the 10 pages that are asked for most, cached, and a search for the rest. When does that beat each of them?

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Fresh input costs $2 per million tokens and a cache read $0.10. Your search sends 1,000 tokens. How large may a cached library be before it costs more, and what does that assume?

<div slot="answer">

About 20,000 tokens: 2 ÷ 0.10 = 20 times the search. It assumes that nearly every question finds the cache alive. Cold questions pay the write price, which is 25 times the read price.

</div>
</recall-q>
<recall-q id="r2">

Your cached library works, and a teammate now puts the most relevant page first for each question. What happens to the bill, and what do you do instead?

<div slot="answer">

Every question has a new start, so all of it is written each time and nothing is read. It costs more than no cache at all. Keep a fixed order, and name the best pages after the breakpoint.

</div>
</recall-q>
<recall-q id="r3">

Three pages change several times a day, the others almost never. How do you build the request?

<div slot="answer">

Calm pages first with a breakpoint after them, then the three busy pages with a second breakpoint, then the question. An edit then rewrites only the busy part. The order alone is not enough, because entries exist only at breakpoints.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-prompt-caching,anthropic-pricing,anthropic-contextual-retrieval,openai-prompt-caching,nolima-paper"></res-list>
