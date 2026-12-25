---
id: 12-production/prompt-and-semantic-caching
title: Prompt caching and semantic caching
build: A prompt ordered so that the provider can reuse its start, with the bill for 100 requests before and after. And a semantic cache that returns stored answers by meaning, with a threshold and a count of the wrong answers it gives.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["token-pricing", "embedding", "cosine-similarity"]
widget: prompt-and-semantic-caching
sources:
  - Anthropic, Prompt caching | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | opened 2026-12-26
  - OpenAI, Prompt caching | https://developers.openai.com/api/docs/guides/prompt-caching | opened 2026-12-26
  - Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | opened 2026-12-26
  - OpenAI, Pricing | https://developers.openai.com/api/docs/pricing | opened 2026-12-26
  - Portkey, Cache (simple and semantic) | https://portkey.ai/docs/product/ai-gateway/cache-simple-and-semantic | opened 2026-12-26
  - Redis, Cache LLM responses | https://redis.io/docs/latest/develop/ai/redisvl/user_guide/how_to_guides/llmcache/ | opened 2026-12-26
  - vCache, Verified Semantic Prompt Caching | https://arxiv.org/abs/2502.03771 | opened 2026-12-26
  - GPT Semantic Cache | https://arxiv.org/abs/2411.05276 | opened 2026-12-26
  - ProjectDiscovery, How We Cut LLM Costs by 59% With Prompt Caching | https://projectdiscovery.io/blog/how-we-cut-llm-cost-with-prompt-caching | opened 2026-12-26
---

Your assistant sends the same 8,700 tokens of tools, rules and handbook with every question, and pays for them every time. Two caches can help, and they share little more than a name. One makes the repeated tokens cheap and cannot change an answer. The other skips the model completely, and can hand a customer the answer to somebody else's question. You will build both, and measure what the second one gets wrong.

### What runs on this page

- **No model runs and no request is sent.** The prompt cache is a small simulation of Anthropic's published rules. Its token counts are invented.
- **Prices and cache rules are real**, read on the vendors' pages on 26 December 2026.
- **The sentence vectors are real.** A small embedding model, all-MiniLM-L6-v2, was run once and its output saved. The texts belong to an invented parcel-locker company, and there are only 57 of them. The counts show how things fail, not how often they will fail for you.

## Predict

The first line of a prompt is the current time. Then come tools, rules and a handbook: 8,700 tokens that never change today. A second request follows a minute later with the same 8,700 tokens.

<predict-q id="p-clock" kind="number" answer="0" tolerance="0">

The provider caches prompts. How many of those 8,700 tokens can the second request read from the cache?

<div slot="reveal">

**None.** The cache matches from the first token and stops at the first difference. The clock is that difference, and everything after it counts as new. One line of 20 tokens spoils 8,700.

</div>
</predict-q>

## Play

First the prompt. The parts are in the order somebody happened to write them.

1. Look at the cost of 100 requests. Is the cache helping?
2. Move the parts until most of the prompt says "read from the cache". Then move the mark. What is the lowest cost you can reach?
3. With your best order, set the time between requests to 6 minutes. What happened?

<prompt-order id="order"></prompt-order>

The player compares two requests part by part, in your order and with your mark.

<flow-player flow="prefix-match" input-from="#order" title="Request 2 looks for the start of request 1"></flow-player>

Now the other cache. It stores answers, and compares questions by meaning. Lower the threshold slowly. Then try to find a setting with no wrong page and more than one right one.

<meaning-cache id="meaning"></meaning-cache>

## The idea

| | Prompt cache | Semantic cache |
|---|---|---|
| Where it lives | At the model provider | In your own service |
| What it stores | The model's work on the start of a prompt | Finished answers |
| When it hits | The start is identical | The question is similar enough |
| What you save | Most of the price of those input tokens | The whole request |
| Can it give a wrong answer? | No. The model still reads everything and still answers | **Yes** |

**[[Prompt caching|prompt-caching]] is about order.** A provider can reuse its work only up to the first difference. So put what never changes at the front, and what changes with every request at the end.

<catch-up id="token-pricing">

In this lesson: input costs $2 per million tokens. Writing it to the cache costs $2.50, and reading it from the cache $0.10.

</catch-up>

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="Two prompts drawn as strips. With the clock first, everything after it is new. With the clock last, everything before it is reused.">
  <text x="14" y="32" font-size="21">same words, other order</text>
  <path class="ink hl" d="M12 41 Q110 47 232 40"/>
  <path class="ink no" d="M16 70 L60 70 L60 104 L16 104 Z"/>
  <path class="ink" d="M60 70 L280 70 L280 104 L60 104"/>
  <text x="20" y="93" font-size="15">clock</text>
  <text x="88" y="93" font-size="16">tools, rules, handbook</text>
  <text x="16" y="128" font-size="16" class="soft">all of it new, every time</text>
  <path class="ink hl" d="M16 166 L236 166 L236 200 L16 200 Z"/>
  <path class="ink" d="M236 166 L280 166 L280 200 L236 200"/>
  <text x="40" y="189" font-size="16">tools, rules, handbook</text>
  <text x="240" y="189" font-size="15">clock</text>
  <text x="16" y="224" font-size="16" class="soft">reused</text>
  <text x="14" y="256" font-size="17">still first, changing last</text>
</svg>
</figure>

**A [[semantic cache|semantic-cache]] is about distance.** It turns each question into a vector and looks for the nearest stored one. If the similarity reaches a threshold, you return the stored answer.

<catch-up id="embedding">

In this lesson: each question is a list of 384 numbers, made once by a small model and saved.

</catch-up>

<catch-up id="cosine-similarity">

In this lesson: the vectors have length 1, so similarity is one sum of products. 1 means the same direction.

</catch-up>

But similar is not the same. When the cache returns the answer to a different question, that is a [[false hit|false-hit]]. Nothing crashes and nothing is logged as an error. The user gets a fluent answer, fast, to something they did not ask.

## Code along

Four steps, two for each cache. Gaps are marked `____`. A request is a list of `(text, tokens)`, one for each part.

### Step 1: find the shared start

Each part also says how often it changes: 0 only with a release, 1 once a day, 2 for every customer, 3 in every request.

<py-cell id="s1-start" title="Step 1 · shared start, and a better order" uses="handbook,handbook_vectors,two_caches">
<script type="text/x-python" data-part="starter">
def shared_start(old, new):
    """Tokens at the start of `new` that repeat `old` exactly."""
    total = 0
    for a, b in zip(old, new):
        if a != b:
            ____                                   # the first difference: what now?
        total += b[1]
    return total

def by_change(parts):
    return sorted(parts, key=lambda part: ____)    # what changes least comes first

for label, parts in (("as drawn", PARTS), ("ordered", by_change(PARTS))):
    print(f"{label:9}", " > ".join(part["name"] for part in parts))
    print(f"          {shared_start(request(parts, 0), request(parts, 1)):,} tokens repeat from the start")
</script>
<script type="text/x-python" data-part="solution">
def shared_start(old, new):
    """Tokens at the start of `new` that repeat `old` exactly."""
    total = 0
    for a, b in zip(old, new):
        if a != b:
            break
        total += b[1]
    return total

def by_change(parts):
    return sorted(parts, key=lambda part: part["changes"])

for label, parts in (("as drawn", PARTS), ("ordered", by_change(PARTS))):
    print(f"{label:9}", " > ".join(part["name"] for part in parts))
    print(f"          {shared_start(request(parts, 0), request(parts, 1)):,} tokens repeat from the start")
</script>
<script type="text/x-python" data-part="check">
_a = [("rules", 100), ("ann", 10), ("handbook", 500)]
_b = [("rules", 100), ("bob", 10), ("handbook", 500)]
_n = shared_start(_a, _b)
assert _n != 600, "You skipped the difference and went on counting. The handbook after it cannot be reused: stop at the first difference with break."
assert _n != 610, "You counted the part that differs, and what follows it. Leave the loop with break."
assert _n == 100, f"Only the rules repeat before the first difference: 100 tokens. You returned {_n!r}."
_p = [{"name": "x", "tokens": 5, "changes": 3}, {"name": "y", "tokens": 9, "changes": 0}, {"name": "z", "tokens": 1, "changes": 1}]
_o = [p["name"] for p in by_change(_p)]
assert _o != ["z", "x", "y"], "You sorted by size. Size does not break a cache, change does: part['changes']."
assert _o != ["x", "z", "y"], "That puts what changes most first. The part that changes least belongs at the front."
assert _o == ["y", "z", "x"], f"Sorted by how often they change, the parts are y, z, x. You returned {_o}."
</script>
<div data-hint>After the first difference nothing counts. Which word leaves a <code>for</code> loop?</div>
<div data-hint>The sort key is <code>part["changes"]</code>.</div>
</py-cell>

0 tokens against 8,700, and not one word of the prompt changed.

### Step 2: what a run costs

You mark the end of the start you want stored. This mark is a [[cache breakpoint|cache-breakpoint]]. The first request pays *extra* to write that start. Later ones read it at a small part of the price, as long as it is still there. It lives for 5 minutes, and each use starts the 5 minutes again.

<py-cell id="s2-bill" title="Step 2 · the bill for 100 requests" uses="handbook,handbook_vectors,two_caches" needs="s1-start">
<script type="text/x-python" data-part="starter">
INPUT, READ, WRITE = 2.00, 0.10, {5: 2.50, 60: 4.00}      # dollars per million. WRITE depends on the lifetime

def bill(requests, breakpoint_at, gap_minutes=0.5, lifetime=5):
    last_used, read, written, fresh = {}, 0, 0, 0
    for i, parts in enumerate(requests):
        now = i * gap_minutes
        start = tuple(parts[:breakpoint_at])               # everything before the mark
        size = sum(tokens for _, tokens in start)
        fresh += sum(tokens for _, tokens in parts[breakpoint_at:])
        if start in last_used and ____:                    # is it still alive?
            read += size
        else:
            written += size
        last_used[start] = now                             # every use starts the lifetime again
    return (read * READ + ____ + fresh * INPUT) / 1_000_000      # the price of writing

ordered = by_change(PARTS)
print(f"no cache                   ${100 * 9_100 * INPUT / 1_000_000:.2f}")
for label, parts, mark in (("as drawn, mark after 5", PARTS, 5), ("ordered, mark after 3", ordered, 3), ("ordered, mark at the end", ordered, 6)):
    print(f"{label:26} ${bill([request(parts, i) for i in range(100)], mark):.2f}")
</script>
<script type="text/x-python" data-part="solution">
INPUT, READ, WRITE = 2.00, 0.10, {5: 2.50, 60: 4.00}      # dollars per million. WRITE depends on the lifetime

def bill(requests, breakpoint_at, gap_minutes=0.5, lifetime=5):
    last_used, read, written, fresh = {}, 0, 0, 0
    for i, parts in enumerate(requests):
        now = i * gap_minutes
        start = tuple(parts[:breakpoint_at])               # everything before the mark
        size = sum(tokens for _, tokens in start)
        fresh += sum(tokens for _, tokens in parts[breakpoint_at:])
        if start in last_used and now - last_used[start] < lifetime:
            read += size
        else:
            written += size
        last_used[start] = now                             # every use starts the lifetime again
    return (read * READ + written * WRITE[lifetime] + fresh * INPUT) / 1_000_000

ordered = by_change(PARTS)
print(f"no cache                   ${100 * 9_100 * INPUT / 1_000_000:.2f}")
for label, parts, mark in (("as drawn, mark after 5", PARTS, 5), ("ordered, mark after 3", ordered, 3), ("ordered, mark at the end", ordered, 6)):
    print(f"{label:26} ${bill([request(parts, i) for i in range(100)], mark):.2f}")
</script>
<script type="text/x-python" data-part="check">
_near = lambda a, b: abs(a - b) < 1e-9
_r = [[("rules", 1_000), (f"q{i}", 100)] for i in range(3)]
_late = bill(_r, 1, gap_minutes=6)
assert not _near(_late, 0.0033), "Your cache never expires. With 6 minutes between requests and a 5-minute lifetime, every request writes again: compare now - last_used[start] with lifetime."
assert _near(_late, 0.0081), f"Three requests 6 minutes apart write 1,000 tokens each at $2.50, plus 300 fresh at $2: $0.0081. You returned {_late!r}."
_soon = bill(_r, 1, gap_minutes=4)
assert _near(_soon, 0.0033), f"4 minutes apart, one write and two reads: 2,500 + 200 + 600 millionths, so $0.0033. You returned {_soon!r}. The age is now - last_used[start], and it must be below the lifetime."
_hour = bill(_r, 1, gap_minutes=6, lifetime=60)
assert not _near(_hour, 0.0033), "You used the 5-minute write price for a 1-hour cache. Look it up: WRITE[lifetime]."
assert _near(_hour, 0.0048), f"With a 1-hour lifetime: one write at $4 and two reads, $0.0048. You returned {_hour!r}."
</script>
<div data-hint>The age is <code>now - last_used[start]</code>. It must be smaller than <code>lifetime</code>.</div>
<div data-hint>Written tokens cost <code>written * WRITE[lifetime]</code>.</div>
</py-cell>

$1.82 without a cache, **$2.27** with the parts as drawn, **$0.19** when ordered. Caching made the first design 25% dearer, because it wrote 100 times and never read. The last line is the trap for people who ordered well: with the mark after the question, each request stores a start that never comes back, and the good order saves nothing.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="Three bars. No cache costs 1.82 dollars. The prompt as drawn costs 2.27. The ordered prompt costs 0.19.">
  <text x="16" y="40" font-size="17">no cache</text>
  <path class="ink" d="M130 26 L370 26 L370 46 L130 46 Z"/>
  <text x="382" y="42" font-size="17">$1.82</text>
  <text x="16" y="84" font-size="17">as drawn</text>
  <path class="ink no" d="M130 70 L396 70 L396 90 L130 90 Z"/>
  <text x="404" y="86" font-size="17">$2.27</text>
  <text x="16" y="128" font-size="17">ordered</text>
  <path class="ink hl" d="M130 114 L155 114 L155 134 L130 134 Z"/>
  <text x="168" y="130" font-size="17">$0.19</text>
  <text x="130" y="160" font-size="15" class="soft">100 requests, input only</text>
</svg>
</figure>

### Step 3: look up by meaning

`similarity(a, b)` is supplied for the recorded texts. Find the nearest stored question, then decide.

<py-cell id="s3-lookup" title="Step 3 · nearest, then a threshold" uses="handbook,handbook_vectors,two_caches">
<script type="text/x-python" data-part="starter">
def lookup(question, cache, threshold):
    """The stored question whose answer we may return, or None. `cache` is a list of stored questions."""
    best = max(cache, key=lambda stored: ____, default=None)      # the nearest one
    if best is not None and ____:                                 # near enough?
        return best
    return None

stored = STREAM[:23]                               # the handbook's 23 page titles, already answered
for question in ("What is the largest parcel weight?", "How do I rotate a partner API key?", "How many days of holiday do I get?"):
    near = lookup(question, stored, 0)
    print(f"{question}\n   nearest: {near}", f"{similarity(question, near):.2f}" if near else "")
    print(f"   at 0.90: {lookup(question, stored, 0.90)}   at 0.80: {lookup(question, stored, 0.80)}")
</script>
<script type="text/x-python" data-part="solution">
def lookup(question, cache, threshold):
    """The stored question whose answer we may return, or None. `cache` is a list of stored questions."""
    best = max(cache, key=lambda stored: similarity(question, stored), default=None)
    if best is not None and similarity(question, best) >= threshold:
        return best
    return None

stored = STREAM[:23]                               # the handbook's 23 page titles, already answered
for question in ("What is the largest parcel weight?", "How do I rotate a partner API key?", "How many days of holiday do I get?"):
    near = lookup(question, stored, 0)
    print(f"{question}\n   nearest: {near}", f"{similarity(question, near):.2f}" if near else "")
    print(f"   at 0.90: {lookup(question, stored, 0.90)}   at 0.80: {lookup(question, stored, 0.80)}")
</script>
<script type="text/x-python" data-part="check">
_q, _c = "What is the largest parcel weight?", ["Annual leave", "Largest parcel size and weight", "Database backups"]
_g = lookup(_q, _c, 0.9)
assert _g != "Annual leave" and _g != "Database backups", f"You returned {_g!r}, which is not the nearest. The key for max is similarity(question, stored)."
assert _g == "Largest parcel size and weight", f"The nearest scores 0.91, which reaches 0.9, so it is a hit. You returned {_g!r}. Compare similarity(question, best) with the threshold, using >=."
assert lookup(_q, _c, 0.95) is None, "0.91 does not reach 0.95, so this must be a miss: return None. Compare the similarity with `threshold`."
assert lookup(_q, [], 0.5) is None, "An empty cache has no nearest question. Keep `default=None` and test for it."
</script>
<div data-hint>The key gives each stored question its score: <code>similarity(question, stored)</code>.</div>
<div data-hint>A hit needs <code>similarity(question, best) >= threshold</code>.</div>
</py-cell>

The holiday question has a page, "Annual leave". Its nearest neighbour is "Support hours", at 0.29. This is a miss, and a miss is cheap: you ask the model. The costly error is the other one.

### Step 4: count the false hits

Send all 57 texts through an empty cache. A miss is answered and stored. A hit is **right** when both questions belong to the same page of the handbook, which we know because we wrote it.

<py-cell id="s4-false" title="Step 4 · hits, and how many are wrong" uses="handbook,handbook_vectors,two_caches" needs="s3-lookup">
<script type="text/x-python" data-part="starter">
def run_cache(stream, threshold):
    cache, hits = [], []
    for question in stream:
        stored = lookup(question, cache, threshold)
        if stored is None:
            cache.append(question)                 # a miss: ask the model, keep the answer
        else:
            hits.append((question, stored, ____))  # right? PAGE[text] is the page that answers a text
    return hits

def false_hit_rate(hits):
    """The share of HITS that are wrong."""
    return ____ / len(hits) if hits else 0.0

for threshold in (0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4):
    hits = run_cache(STREAM, threshold)
    print(f"{threshold:.2f}: {len(hits):2} hits of {len(STREAM)}, {false_hit_rate(hits):4.0%} of them wrong")
</script>
<script type="text/x-python" data-part="solution">
def run_cache(stream, threshold):
    cache, hits = [], []
    for question in stream:
        stored = lookup(question, cache, threshold)
        if stored is None:
            cache.append(question)                 # a miss: ask the model, keep the answer
        else:
            hits.append((question, stored, PAGE[stored] == PAGE[question]))
    return hits

def false_hit_rate(hits):
    """The share of HITS that are wrong."""
    return sum(not right for _, _, right in hits) / len(hits) if hits else 0.0

for threshold in (0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4):
    hits = run_cache(STREAM, threshold)
    print(f"{threshold:.2f}: {len(hits):2} hits of {len(STREAM)}, {false_hit_rate(hits):4.0%} of them wrong")
</script>
<script type="text/x-python" data-part="check">
_h = run_cache(["Largest parcel size and weight", "What is the largest parcel weight?"], 0.9)
assert len(_h) == 1 and _h[0][2] is True, f"Both texts belong to the page 'parcel-size', so this hit is right: (question, stored, True). You returned {_h}. Compare the pages, not the texts: PAGE[stored] == PAGE[question]."
_h = run_cache(["Restart a BX-200 locker", "Restart a BX-210 locker"], 0.9)
assert len(_h) == 1 and _h[0][2] is False, f"Two different machines, two different pages, so this hit is wrong. You returned {_h}. Compare PAGE[stored] with PAGE[question]."
_r = false_hit_rate([("a", "b", True), ("c", "d", False), ("e", "f", True), ("g", "h", True)])
assert _r != 0.75, "That is the share that is right. Count the hits where `right` is False."
assert _r == 0.25, f"One wrong hit of four is 0.25. You returned {_r!r}. Sum `not right` over the hits."
</script>
<div data-hint>Two questions share an answer when they share a page: <code>PAGE[stored] == PAGE[question]</code>.</div>
<div data-hint><code>sum(not right for _, _, right in hits)</code></div>
</py-cell>

Read the first row again. At 0.95, the strictest setting, there is **one hit, and it is wrong**. Lowering the threshold buys more hits, and at every setting between a third and all of them are wrong.

## Break it

<break-it id="b1">

**Experiment 1: a quiet afternoon.** The order is perfect and the mark is right. Traffic drops, and requests now come 6 minutes apart. The start lives for 5.

<predict-q id="b1-p" kind="choice">

What do 100 requests cost now? Without a cache they cost $1.82.

- $0.19, as before: the prompt is the same
- About $1, half the saving
- <span data-correct>More than $1.82</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · slower than the lifetime" uses="handbook,handbook_vectors,two_caches">
<script type="text/x-python" data-part="starter">
ordered = sorted(PARTS, key=lambda part: part["changes"])
run = [request(ordered, i) for i in range(100)]
for gap in (0.5, 4, 6):
    for lifetime in (5, 60):
        b = bill(run, 3, gap, lifetime)
        print(f"{gap:3} minutes apart, kept {lifetime:2} minutes: ${b['dollars']:.2f}   read {b['read']:>7,}   written {b['written']:>7,}")
</script>
</py-cell>

<div slot="why">

**$2.25, more than without a cache.** Every request finds an expired start, so every request pays the 25% extra to write, and nobody reads. Nothing in your code changed. Traffic did.

A cache write is a bet that the same start comes again in time. With a 1-hour lifetime the write costs twice the input price instead of 1.25 times, and the bill is $0.20 at either speed. Each use starts that hour again, too. Another option is a small request with the same start before the 5 minutes end: it keeps the start alive, and you pay a read each time. So choose the lifetime from the *gaps* between requests, not from the daily total. Quiet hours, small customers and test environments are where the bet is lost.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one digit.** The cache holds the answer to "Restart a BX-200 locker". A technician stands in front of the newer machine and asks "Restart a BX-210 locker". You raised the threshold to 0.95 to be safe.

<predict-q id="b2-p" kind="choice">

What does the technician get?

- The model's answer: the questions are about different machines
- <span data-correct>The BX-200 instructions, because the similarity is above 0.95</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · similar is not the same" uses="handbook,handbook_vectors,two_caches">
<script type="text/x-python" data-part="starter">
old, new = "Restart a BX-200 locker", "Restart a BX-210 locker"
print(f"similarity {similarity(new, old):.3f}, from the cache at 0.95: {lookup(new, [old], 0.95)}\n")
print("they are told:   ", ". ".join(BY_ID[PAGE[old]]["text"].split(". ")[1:3]))
print("they should hear:", ". ".join(BY_ID[PAGE[new]]["text"].split(". ")[1:3]))

right = [(similarity(a, b), a, b) for i, a in enumerate(STREAM) for b in STREAM[:i] if PAGE[a] == PAGE[b]]
print(f"\nclosest pair that does share an answer: {max(right)[0]:.3f}, {max(right)[1:]}")

def guarded(question, cache, threshold):           # only compare questions that name the same codes
    return lookup(question, [stored for stored in cache if codes(stored) == codes(question)], threshold)

print("\nwith a guard on codes:", guarded(new, [old], 0.95))
for threshold in (0.9, 0.8, 0.7, 0.6):
    hits = run_cache(STREAM, threshold, guarded)
    print(f"{threshold}: {len(hits)} hits, {sum(not right for *_, right in hits)} wrong")
</script>
</py-cell>

<div slot="why">

**Wrong instructions, at 0.962.** They hold the button for 10 seconds instead of 25. The closest pair that really shares an answer scores only 0.909. So here **no threshold keeps one right hit and drops this wrong one**. Tuning cannot fix it.

An embedding measures what a text is *about*, and both are about restarting a locker. Numbers, codes, names, dates and "not" change the answer and hardly move the vector. The guard takes them out of the embedding's hands: different codes, no hit. With it, 0.7 gives 3 hits and none wrong. At 0.6 two wrong ones are back, and they contain no code at all: "Customer has no pickup code" got the answer to "Expired pickup codes".

</div>
</break-it>

## In real models

What we expect to last:

- **A prompt cache matches from the start and exactly.** Order by how often things change.
- **Writing costs more than normal input at the vendors below.** A start must be read again to pay for itself.
- **A prompt cache cannot make an answer wrong. A semantic cache can,** and no error will tell you.
- **Measure the false hits, not only the hit rate.** A dashboard with a high hit rate can be a list of wrong answers.

<right-now checked="2026-12-26">

**Prompt caching at two vendors.** Read on their pages on 26 December 2026. <claim-tag kind="documented"></claim-tag>

| | Anthropic | OpenAI, GPT-5.6 and later |
|---|---|---|
| How it starts | You add `cache_control`, up to 4 breakpoints | On by default. You can also set breakpoints yourself |
| Shortest start | 512 tokens on the current models, more on some older ones | 1,024 tokens |
| Writing | 1.25 × input for 5 minutes, 2 × for 1 hour | 1.25 × for at least 30 minutes, 2.5 × for 12 hours |
| Reading | 0.1 × input. 0.05 × on Sonnet and Opus 5.6 and 5.5, 0.025 × on Fable and Mythos 5.2 and 5.1 | 0.1 × input. 0.05 × on GPT-6.3 and 6.2 Astra, 6.2 and 6.1 Sol, and 6.1 Terra |
| Counts toward the input rate limit | Reads do not, by default | "Cached input tokens still count toward tokens-per-minute limits." |

| Per million tokens | Input | Write, short | Read | Output |
|---|---|---|---|---|
| Claude Sonnet 5.6 | $2 | $2.50 | $0.10 | $10 |
| GPT-6.2 Sol (short context) | $2 | $2.50 | $0.10 | $10 |

- **Too short is silent.** Anthropic: a prompt below the minimum is processed without caching and "returns no error".
- **From GPT-6.2**, OpenAI's guide says that the top-level `instructions` field is added *after* the input and is billed uncached. Text you want to reuse belongs in the first developer message.

**Semantic caches.** Portkey's gateway documents a default similarity threshold of 0.95. Redis' guide starts with a distance of 0.1 and says "the right semantic similarity threshold is not a fixed quantity". These numbers belong to other embedding models, so they cannot be compared with ours. Authors of a 2024 paper report hit rates of 61.6% to 68.8% on their own question sets, with more than 97% of hits correct. <claim-tag kind="reported"></claim-tag> Ours did far worse on 57 texts written to be different from each other. Only your own questions can tell you where you are.

Sources: [Anthropic: prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [OpenAI: prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching) · [Anthropic: pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [OpenAI: pricing](https://developers.openai.com/api/docs/pricing) · [Portkey: cache](https://portkey.ai/docs/product/ai-gateway/cache-simple-and-semantic) · [Redis: cache LLM responses](https://redis.io/docs/latest/develop/ai/redisvl/user_guide/how_to_guides/llmcache/) · [GPT Semantic Cache](https://arxiv.org/abs/2411.05276)

</right-now>

**What to do with this as an engineer**

1. Order every prompt: tools, fixed rules, documents, then the user, the time and the question.
2. Put the mark after the last part that the next requests share, even one that changes once a day, like our handbook. Log the tokens written and read for every request, and alert when reads drop.
3. Do prompt caching first. It needs no quality check, because it cannot change what the model is given.
4. Add a semantic cache only for questions that many people ask in the same way and whose answer is the same for everyone. Label a few hundred real pairs before you switch it on.
5. Start it in shadow: look up, log what it would have said, and still ask the model.

## Go deeper

### What the provider stores

Not your text, and not an answer. A model reads a prompt token by token and computes a set of numbers, called keys and values, for each one. Later tokens look back at them. These numbers are the costly part of reading, and they are what a prompt cache keeps. OpenAI's guide says so too.

The numbers for token 500 depend on tokens 1 to 499. Change token 3 and all the later ones are different, even where the text is the same. That is why a cache can only match from the start, and why this will stay true for models that read this way. [The KV cache](#/l/7-inference/kv-cache) builds the mechanism inside one reply, and [Prompt caching](#/l/7-inference/prompt-caching) builds the server's side of this lesson.

Two results follow. The model still computes your question and its reply, so nothing about the answer is reused. And skipping work also saves time: a long cached start usually means an earlier first token.

### When a write pays for itself

At today's Sonnet prices a normal read costs $2 per million, so for one start of a million tokens:

| Uses within the lifetime | No cache | 5-minute cache | 1-hour cache |
|---|---|---|---|
| 1 | $2.00 | $2.50 | $4.00 |
| 2 | $4.00 | **$2.60** | $4.10 |
| 3 | $6.00 | $2.70 | **$4.20** |

A 5-minute write pays from the second use and a 1-hour write from the third. The bet is lost in three ways: the start is never the same, the next request comes too late, or the start is written many times at once.

### What breaks a start

| Change | What it breaks | Fix |
|---|---|---|
| A clock, a request id, a random order | Everything after it | Move it to the end. Often the date is enough |
| The user's name in the system prompt | Sharing between users | Put it in the first user message |
| One tool added or edited | Everything: tools come first at Anthropic | Release tools together |
| JSON with keys in changing order | Everything after it | Sort the keys. Anthropic names Swift and Go as languages that shuffle them |
| Editing or cutting old messages | Everything after the edit | Add at the end. Shorten rarely, in one large step |
| Switching between models | Everything | Expect a new write: another model computes other numbers |

A mark can also be in the wrong place while the order is right. Anthropic writes a cache entry only at a breakpoint. When it looks for an earlier entry it walks back at most 20 positions from the mark. In an agent that adds many small blocks for each turn, the old entry can be out of reach, so long conversations need a second mark on the way.

Automatic modes move the mark to the end of the request for you. That is right for a conversation, which only grows. It is wrong for our assistant, whose last part is a new question each time: that was the last line in step 2. Both vendors describe the trap and the same fix, a mark after the fixed part.

<wild-card id="projectdiscovery-resend-cost" ask></wild-card>

### Twenty requests at once

A batch job starts 20 requests at the same moment, all with the same new 8,700-token start. You expect one write and 19 reads. But Anthropic's page says that an entry "becomes available only after the first response starts". Before that there is nothing to read.

<py-cell id="d1-burst" title="Exercise · how many pay to write?" uses="handbook,handbook_vectors,two_caches">
<script type="text/x-python" data-part="starter">
def writes_in(sent_at, first_token_after):
    """How many requests write the same new start. `sent_at`: seconds, in order. The lifetime is ignored."""
    readable_from, writes = None, 0
    for t in sent_at:
        if ____:                                   # can this one read?
            continue
        writes += 1
        if readable_from is None:
            readable_from = ____                   # when the first response starts
    return writes

for label, sent_at in (("all at once", [0] * 20), ("one every 0.1 s", [i / 10 for i in range(20)]), ("one, then 19", [0] + [1.0] * 19)):
    n = writes_in(sent_at, 0.9)                    # ASSUMED: the first token comes after 0.9 s
    print(f"{label:16} {n:2} writes   ${(n * 2.50 + (20 - n) * 0.10) * 8_700 / 1_000_000:.3f}")
</script>
<script type="text/x-python" data-part="solution">
def writes_in(sent_at, first_token_after):
    """How many requests write the same new start. `sent_at`: seconds, in order. The lifetime is ignored."""
    readable_from, writes = None, 0
    for t in sent_at:
        if readable_from is not None and t >= readable_from:
            continue
        writes += 1
        if readable_from is None:
            readable_from = t + first_token_after
    return writes

for label, sent_at in (("all at once", [0] * 20), ("one every 0.1 s", [i / 10 for i in range(20)]), ("one, then 19", [0] + [1.0] * 19)):
    n = writes_in(sent_at, 0.9)                    # ASSUMED: the first token comes after 0.9 s
    print(f"{label:16} {n:2} writes   ${(n * 2.50 + (20 - n) * 0.10) * 8_700 / 1_000_000:.3f}")
</script>
<script type="text/x-python" data-part="check">
_n = writes_in([0, 0, 0, 0], 2)
assert _n != 1, "You let requests read as soon as one was sent. Nothing can be read until t >= readable_from."
assert _n == 4, f"Four requests at the same moment all find an empty cache: 4 writes. You returned {_n!r}."
_n = writes_in([10, 11, 12, 13], 2)
assert _n != 1, "readable_from must count from when the first request was SENT: t + first_token_after."
assert _n == 2, f"Sent at 10, readable from 12. So 10 and 11 write, 12 and 13 read: 2 writes. You returned {_n!r}."
</script>
<div data-hint>Reading needs an entry, and it needs to be time: <code>readable_from is not None and t >= readable_from</code>.</div>
<div data-hint>The first response starts at <code>t + first_token_after</code>.</div>
</py-cell>

$0.435 all at once, $0.038 when one goes first: 11 times cheaper for a wait of less than a second. So warm the cache with one request, wait for its first token, then release the rest. The same happens after every deployment that changes the prompt.

### What may a wrong answer cost?

A semantic hit saves a whole request. With a warm prompt cache that is already cheap: 8,700 tokens read, 400 at full price and 300 written cost $0.00467. That is all a hit can earn, and a false hit has to be paid from it.

<py-cell id="d2-worth" title="Exercise · is the semantic cache worth it?" uses="handbook,handbook_vectors,two_caches">
<script type="text/x-python" data-part="starter">
SAVED = (8_700 * 0.10 + 400 * 2 + 300 * 10) / 1_000_000      # dollars saved by one hit

def net(hits, saved, wrong_cost):
    """Dollars earned by these hits. Each is (question, stored, right)."""
    return len(hits) * saved - ____                # what the wrong ones cost

def best_threshold(runs, saved, wrong_cost):
    """The threshold that earns most, or None when all of them lose money. runs: {threshold: hits}"""
    best = max(runs, key=lambda t: net(runs[t], saved, wrong_cost))
    return best if ____ else None

def guarded(question, cache, threshold):
    return lookup(question, [stored for stored in cache if codes(stored) == codes(question)], threshold)

THRESHOLDS = (0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4)
plain = {t: run_cache(STREAM, t) for t in THRESHOLDS}
safe = {t: run_cache(STREAM, t, guarded) for t in THRESHOLDS}
print(f"one hit saves ${SAVED:.5f}")
for cost in (0, 0.02, 0.50):
    print(f"a wrong answer costs ${cost:.2f}: plain {best_threshold(plain, SAVED, cost)}, with the guard {best_threshold(safe, SAVED, cost)}")
print(f"at $0.50 a wrong answer, hits may be wrong {SAVED / 0.50:.2%} of the time")
</script>
<script type="text/x-python" data-part="solution">
SAVED = (8_700 * 0.10 + 400 * 2 + 300 * 10) / 1_000_000      # dollars saved by one hit

def net(hits, saved, wrong_cost):
    """Dollars earned by these hits. Each is (question, stored, right)."""
    return len(hits) * saved - sum(not right for _, _, right in hits) * wrong_cost

def best_threshold(runs, saved, wrong_cost):
    """The threshold that earns most, or None when all of them lose money. runs: {threshold: hits}"""
    best = max(runs, key=lambda t: net(runs[t], saved, wrong_cost))
    return best if net(runs[best], saved, wrong_cost) > 0 else None

def guarded(question, cache, threshold):
    return lookup(question, [stored for stored in cache if codes(stored) == codes(question)], threshold)

THRESHOLDS = (0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4)
plain = {t: run_cache(STREAM, t) for t in THRESHOLDS}
safe = {t: run_cache(STREAM, t, guarded) for t in THRESHOLDS}
print(f"one hit saves ${SAVED:.5f}")
for cost in (0, 0.02, 0.50):
    print(f"a wrong answer costs ${cost:.2f}: plain {best_threshold(plain, SAVED, cost)}, with the guard {best_threshold(safe, SAVED, cost)}")
print(f"at $0.50 a wrong answer, hits may be wrong {SAVED / 0.50:.2%} of the time")
</script>
<script type="text/x-python" data-part="check">
_h = [("a", "b", True)] * 3 + [("c", "d", False)]
_n = net(_h, 1, 10)
assert _n != 4 - 40, "You charged every hit as wrong. Only hits with right == False cost money."
assert _n != 4 - 30, "You charged the right hits. Count `not right`."
assert _n == -6, f"Four hits save 4 and one wrong answer costs 10: -6. You returned {_n!r}."
_runs = {0.9: [("a", "b", True)], 0.5: _h}
assert best_threshold(_runs, 1, 0) == 0.5, "When a wrong answer costs nothing, more hits are always better: 0.5 earns 4 and 0.9 earns 1."
assert best_threshold(_runs, 1, 10) == 0.9, "At 10 a wrong answer, 0.9 earns 1 and 0.5 loses 6."
assert best_threshold({0.5: _h}, 1, 10) is None, "Every threshold here loses money, so the answer is None: do not switch the cache on. Test that the best net is above 0."
</script>
<div data-hint>Count the wrong hits as in step 4, then multiply by <code>wrong_cost</code>.</div>
<div data-hint>Only return it when it earns something: <code>net(runs[best], saved, wrong_cost) > 0</code>.</div>
</py-cell>

When wrong answers are free, the loosest setting wins. At two cents each, no plain threshold makes money, and the guarded one works at 0.7. At fifty cents, fewer than 1 hit in 100 may be wrong. Your price for a wrong answer comes from support calls, refunds and lost trust. [Cost per successful task](#/l/12-production/cost-per-successful-task) shows how to estimate it.

Be careful with the "0 wrong" of the guard: it is 0 of 3 hits. To show a rate below 1 in 100 you need several hundred labelled hits.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="A line of similarity from 0.6 to 1. Right pairs and wrong pairs are mixed along it. The highest mark, at 0.96, is a wrong one, so no cut separates them.">
  <text x="16" y="30" font-size="19">where would you cut?</text>
  <path class="ink" d="M24 110 L440 110"/>
  <path class="ink" d="M24 102 L24 118 M440 102 L440 118"/>
  <text x="16" y="140" font-size="15" class="soft">0.6</text>
  <text x="428" y="140" font-size="15" class="soft">1</text>
  <path class="ink hl" d="M43 100 L43 120 M106 100 L106 120 M298 100 L298 120 M345 100 L345 120"/>
  <path class="ink no" d="M92 84 L102 96 M102 84 L92 96 M140 84 L150 96 M150 84 L140 96 M396 84 L406 96 M406 84 L396 96"/>
  <text x="330" y="74" font-size="16">BX-200 / BX-210</text>
  <text x="272" y="140" font-size="15" class="soft">right pairs</text>
  <text x="16" y="174" font-size="16">the highest score of all is a wrong pair</text>
</svg>
</figure>

### Before you turn a semantic cache on

- **Who may see this answer?** An answer made for one customer must not reach another. Put the tenant, the language and the user's rights into the key, and compare vectors only inside it. Redis' guide does this with tags. For "where is my parcel?", do not cache at all.
- **How long is it true?** Store the version of the documents with the answer, and drop the entry when they change. A lifetime alone serves yesterday's refund rule until it ends.
- **What did the model see?** Portkey's page says "The **system prompt is ignored**" when it looks for a hit. If you ship a new prompt, old answers stay until you clear them. Put the prompt's version in the key.
- **What came before?** "And on Sunday?" means nothing without the previous message. Use the cache for first messages only, or for a rewritten question that stands alone.
- **Was the stored answer right?** A cache repeats one bad answer to everyone. Let a thumbs-down delete the entry.

Our own label is generous too. "How large a refund can a support agent approve?" and "How long until the customer has their money back?" are on the same page, so we count a hit between them as right. A short stored answer about the first would not answer the second. Judge pairs by the *answer*, not by the page.

One threshold for everything is a rough tool. The authors of vCache argue that "static thresholds do not give formal correctness guarantees", and learn a separate one for each stored question. Cheaper steps come first: exact match after cleaning up spaces and capitals, a guard on codes and numbers, and a small model that is asked "do these two have the same answer?" for the uncertain middle.

### Which cache for which problem

| Situation | Use | Why |
|---|---|---|
| Long fixed instructions, many users | Prompt cache | The start repeats, the questions do not |
| A long conversation or an agent | Prompt cache, mark at the end | Every turn repeats all the earlier ones |
| The same question, word for word | Exact-match cache in your own store | No embedding and almost no risk |
| Public questions, asked in many ways | Semantic cache, guarded | One answer serves everybody |
| Answers that depend on the user or the hour | Prompt cache only | A stored answer is wrong for the next person |
| One long document, asked about once | None | A write that is never read costs extra |

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| Cached tokens are always 0 | Something changes near the start, or the start is too short | Compare the raw bytes of two requests and find the first difference |
| Tokens written on every request, none read | The mark is after a changing part | Move the mark to the last fixed part |
| Reads drop every night | Gaps longer than the lifetime | Plot the gaps between requests |
| Hits in tests, misses in production | Several workers build the JSON differently, or a name is in the prompt | Hash the start and log the hash |
| The bill rises after a batch job starts | All requests began together | Send one, wait, then the rest |
| The semantic hit rate jumps to 90% | The threshold is a distance and was treated as a similarity, or the reverse | Look up two unrelated questions |
| A fixed document is still answered wrongly | Old answers in the semantic cache | Put the document version in the key |

### Harder exercises

1. Two features share tools and rules but use different handbooks. Where do you put two marks? Extend `bill` to find the longest live start.
2. Shuffle `STREAM` 100 times and average hits and false hits at 0.7. Which of our numbers depended on the order?
3. Extend the guard with numbers, dates and the word "not". Which hits do you lose?
4. The handbook changes at 09:00 every day. What does the first minute after it cost with 50 requests in progress?
5. Take 50 pairs of real questions from your own logs. Label whether one answer serves both, then draw right and wrong pairs on one line.

### Interview questions

**Your cache hit rate is zero after a release. Where do you look?**
At the first bytes that differ between two requests. Usual causes: a timestamp or id near the front, a changed tool list, a user's name in the system prompt, unstable JSON order. Then the minimum length and the lifetime.

**Can prompt caching change the answers?**
It is not meant to: the model has the same input and writes a new reply. Replies still vary between identical requests, as they do without a cache. A semantic cache is different, because it returns an old reply.

**How do you choose the threshold of a semantic cache?**
From labelled pairs of your own questions. Choose the false-hit rate you can afford from the cost of a wrong answer, then take the loosest threshold that stays under it. If none does, add guards or do not use the cache.

**When does prompt caching cost more than no caching?**
When starts are written and not read: changing text before the mark, gaps longer than the lifetime, one-off documents, or many parallel first requests.

**Why is a hit rate a poor goal?**
A looser threshold raises it by adding wrong answers. For a prompt cache, a smaller prompt can lower the hit rate and the bill together. Watch dollars per right answer.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A prompt has tools, rules, the user's name, a long document and the question, in that order. Which parts can another user's request read from the cache?

<div slot="answer">

Only tools and rules. The name differs, and nothing after the first difference can be reused. Move the name behind the document.

</div>
</recall-q>
<recall-q id="r2">

Why can a prompt cache make the bill higher?

<div slot="answer">

Writing costs more than normal input. If the start never repeats, or the next request comes after the lifetime, you pay for writes and never read.

</div>
</recall-q>
<recall-q id="r3">

Two questions score 0.96. Why may the stored answer still be wrong, and what helps?

<div slot="answer">

The score says that they are about the same thing, not that they have the same answer. One digit, name or "not" can change it. Guard on codes and numbers, and measure false hits on labelled pairs.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-prompt-caching,openai-prompt-caching,projectdiscovery-prompt-caching-post,redis-semantic-cache-guide,vcache-paper"></res-list>
