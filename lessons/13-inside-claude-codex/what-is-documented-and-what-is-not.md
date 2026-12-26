---
id: 13-inside-claude-codex/what-is-documented-and-what-is-not
title: What is documented, inferred and not public
build: An evidence table for ten common claims about closed models. Code gives each claim its label from quoted, dated sources: documented, inferred or not public.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["open-weights", "parameters", "token-pricing"]
widget: what-is-documented-and-what-is-not
sources:
  - Anthropic, System Card, Claude Opus 5.6 and Sonnet 5.6 | https://www.anthropic.com/claude-opus-5-6-system-card | 2026-12-21
  - Anthropic, Models overview | https://platform.claude.com/docs/en/models/overview | opened 2026-12-26
  - Anthropic, Thinking | https://platform.claude.com/docs/en/build-with-claude/thinking | opened 2026-12-26
  - Anthropic, Thinking blocks | https://platform.claude.com/docs/en/build-with-claude/thinking/reference/blocks | opened 2026-12-26
  - Anthropic, Token counting | https://platform.claude.com/docs/en/build-with-claude/token-counting | opened 2026-12-26
  - Anthropic, Fast mode | https://platform.claude.com/docs/en/build-with-claude/fast-mode | opened 2026-12-26
  - Anthropic, Glossary | https://platform.claude.com/docs/en/about-claude/glossary | opened 2026-12-26
  - Anthropic Privacy Center, Is my data used for model training (commercial) | https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training | 2026-08-18
  - OpenAI, Prompt caching | https://developers.openai.com/api/docs/guides/prompt-caching | opened 2026-12-26
  - OpenAI, GPT-4 Technical Report | https://arxiv.org/abs/2303.08774 | 2023-03-15, revised 2024-03-04
  - OpenAI, Public Summary of Training Content for GPT-6 Astra | https://cdn.openai.com/pdf/gpt-6-astra-eu-ai-act-public-summary-of-training-content.pdf | 2026-09-02
  - Google, Gemini 2.5 report | https://arxiv.org/abs/2507.06261 | 2025, version 6 of 2025-12-19
  - Anthropic, A postmortem of three recent issues | https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues | 2025-09-17
---

"Claude has trillions of parameters." "Temperature 0 always gives the same answer." "They train on whatever you send." You will hear sentences like these in design reviews, and some of them end up in architecture documents. A few are true, some are false, and for some nobody outside the company can know. They all sound equally sure.

In this lesson you build the thing that tells them apart: a table where every claim gets its label from sources, by a rule that code can run.

### What runs on this page

- **The quotes are real.** They come from vendor pages, two technical reports and one [[system card|system-card]], all opened on 26 December 2026.
- **The wording of the ten claims is ours**, and so is each reading of a page as "yes", "no" or "silent". You can check every one: the links are at the top.
- **No model runs here.** We did not ask Claude or GPT about themselves either. The first question shows why that would not help.

## Predict

<predict-q id="p-ask-model" kind="choice">

You want to know how many [[parameters|parameter]] a closed model has. You ask the model through its API, and it answers with a clear number. What do you have?

- Documented: it came from the company's own API
- Inferred: it is evidence, though not proof
- <span data-correct>Nothing you can use: the number needs a source outside the model</span>

<div slot="reveal">

**Nothing you can use.** A model writes likely text. If web pages in its training data repeated a rumour, the rumour is likely text. The company has not stated anything: a sentence a model generates is not a publication by its maker.

The same goes for "which version are you?" and "what were you trained on?". Read the documentation, or the `model` field of the API's response.

</div>
</predict-q>

## Play

Choose a claim, commit to a label, and only then read the evidence. Three things to try:

1. Do claim 4 and claim 7. Did "documented" mean "true"?
2. In claim 7, look at the three sources. Which one is about this model?
3. In claim 9, untick one source. What happens to the label?

<claim-desk id="desk"></claim-desk>

The player shows how your claim got its label. It stops twice to ask you.

<flow-player flow="claim-trace" input-from="#desk" title="From a claim to its label"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="Three labels. Documented: the maker says yes or no. Inferred: the maker is silent, but every fact it rests on is documented. Not public: we looked and it is not there. Below: nobody looked is not a label.">
  <text x="12" y="30" font-size="21">documented</text>
  <text x="26" y="54" font-size="16" class="soft">the maker says yes, or no</text>
  <text x="12" y="92" font-size="21">inferred</text>
  <text x="26" y="116" font-size="16" class="soft">built on documented facts</text>
  <text x="12" y="154" font-size="21">not public</text>
  <text x="26" y="178" font-size="16" class="soft">we looked. it is not there</text>
  <path class="ink hl" d="M10 188 Q100 195 214 187"/>
  <text x="12" y="228" font-size="21">nobody looked</text>
  <path class="ink no" d="M8 223 L146 216"/>
  <text x="26" y="252" font-size="16" class="soft">a to-do, never a label</text>
</svg>
</figure>

<catch-up id="open-weights">

In this lesson: Claude, GPT-6 and Gemini are closed. You cannot open a file and count, so what you know comes from what the maker publishes or from what you can measure at the API.

</catch-up>

A label is a statement about evidence. It is not a measure of how likely the claim is.

| Label | The rule | Example |
|---|---|---|
| **Documented** | The maker says yes or no, about this model | Fast mode is a smaller model. *No:* "Fast mode runs the same model" |
| **Inferred** | The maker does not say it, and every fact it rests on is documented | The same text costs more to send since Opus 4.7 |
| **Not public** | You looked where the maker would say it, and it is not there | The parameter count of Opus 5.6 |

There is a fourth state, **not checked**, for when nobody has looked. It may exist in your notes. It must not appear in the table, because readers will take it for "not public".

Documented also has a direction. Five of our ten claims are documented *as false*.

<predict-q id="p-scope" kind="choice">

Google's report says "The Gemini 2.5 models are sparse mixture-of-experts (MoE)". A [[mixture of experts|mixture-of-experts]] uses only a part of its parameters for each token. A teammate writes in a design document: "Frontier models such as Claude are MoE [Google, 2025]." What is wrong?

- Nothing: it cites a primary source
- <span data-correct>The source is about another maker's model</span>
- The source is too old

<div slot="reveal">

**The source is about another maker's model.** This is the most common mistake in such tables, because the citation looks right and the link works. A statement has a [[scope|claim-scope]]: one maker, some models, one topic. Outside its scope it says nothing.

</div>
</predict-q>

Think of a unit test. A green test proves something about the code it calls, not about a similar module in another repository. The comparison stops at one point. You can run a test again whenever you like. Here you can only read what somebody chose to publish.

## Code along

Four steps. `SOURCES` holds twelve sources and `CLAIMS` the ten claims. Each source has a `vendor`, a list of `models` (`"*"` means all of that vendor's models), a list of `topics`, and `says`: `yes`, `no`, `declines` (the maker says it will not tell) or `silent` (we searched and found nothing).

### Step 1: is this source about this claim?

<py-cell id="s1-covers" title="Step 1 · scope" uses="claim_desk">
<script type="text/x-python" data-part="starter">
def covers(source, claim):
    right_maker = ____
    right_model = "*" in source["models"] or ____
    right_topic = claim["topic"] in source["topics"]
    return right_maker and right_model and right_topic

claim = CLAIMS[6]
print(claim["text"])
for source in SOURCES:
    if claim["topic"] in source["topics"]:
        print(covers(source, claim), "|", source["title"], source["models"])
</script>
<script type="text/x-python" data-part="solution">
def covers(source, claim):
    right_maker = source["vendor"] == claim["vendor"]
    right_model = "*" in source["models"] or claim["model"] in source["models"]
    right_topic = claim["topic"] in source["topics"]
    return right_maker and right_model and right_topic

claim = CLAIMS[6]
print(claim["text"])
for source in SOURCES:
    if claim["topic"] in source["topics"]:
        print(covers(source, claim), "|", source["title"], source["models"])
</script>
<script type="text/x-python" data-part="check">
_s = {s["id"]: s for s in SOURCES}
_c = {c["id"]: c for c in CLAIMS}
assert covers(_s["opus-card"], _c["claude-moe"]) is True, "The Opus 5.6 system card is about Anthropic, Opus 5.6 and this topic, so it covers the claim. Compare claim['model'] with the list source['models']."
assert covers(_s["gemini-report"], _c["claude-moe"]) is False, "Google's report was accepted for a claim about Claude. Both the maker and the model must match."
_other = {**_s["glossary"], "vendor": "OpenAI", "topics": ["moe"]}
assert covers(_other, _c["claude-moe"]) is False, "A page about all of OpenAI's models was accepted for a claim about Anthropic. '*' means all models of THAT maker: compare source['vendor'] with claim['vendor']."
_sib = {**_s["opus-card"], "models": ["Claude Sonnet 5.6"]}
assert covers(_sib, _c["claude-moe"]) is False, "A page about Sonnet 5.6 alone was accepted for Opus 5.6. The same maker is not enough: claim['model'] must be in source['models']."
</script>
<div data-hint>The maker: <code>source["vendor"] == claim["vendor"]</code>.</div>
<div data-hint>The model: <code>claim["model"] in source["models"]</code>. The <code>"*"</code> case is already written.</div>
</py-cell>

One source out of three survives. OpenAI's GPT-4 report declines to describe its design, but it declines for GPT-4, not for Claude.

### Step 2: statement, silence, or nobody looked

`finding` returns two things: the label, and what the maker says (`"yes"`, `"no"` or `None`). A statement beats silence. No source at all is its own case.

<py-cell id="s2-finding" title="Step 2 · read what is in scope" uses="claim_desk" needs="s1-covers">
<script type="text/x-python" data-part="starter">
def finding(claim, sources):
    said = [s["says"] for s in sources if covers(s, claim)]
    if "yes" in said and "no" in said:
        return ("documented", "conflict")       # two pages disagree: a person must read both
    for word in ("yes", "no"):
        if word in said:
            return ____
    if ____:                                    # somebody looked, and found no statement
        return ("not public", None)
    return ("not checked", None)

for claim in CLAIMS[:8]:
    print(finding(claim, SOURCES), "|", claim["text"])
print(finding(CLAIMS[7], []), "| the same claim with no sources")
</script>
<script type="text/x-python" data-part="solution">
def finding(claim, sources):
    said = [s["says"] for s in sources if covers(s, claim)]
    if "yes" in said and "no" in said:
        return ("documented", "conflict")       # two pages disagree: a person must read both
    for word in ("yes", "no"):
        if word in said:
            return ("documented", word)
    if said:                                    # somebody looked, and found no statement
        return ("not public", None)
    return ("not checked", None)

for claim in CLAIMS[:8]:
    print(finding(claim, SOURCES), "|", claim["text"])
print(finding(CLAIMS[7], []), "| the same claim with no sources")
</script>
<script type="text/x-python" data-part="check">
_c = {c["id"]: c for c in CLAIMS}
assert finding(_c["fast-smaller"], SOURCES) == ("documented", "no"), f"The fast mode page says no, so the result is ('documented', 'no'). Yours is {finding(_c['fast-smaller'], SOURCES)}. A denial is documentation too."
assert finding(_c["gemini-moe"], SOURCES) == ("documented", "yes"), f"Google's report says yes. Yours is {finding(_c['gemini-moe'], SOURCES)}."
assert finding(_c["claude-size"], SOURCES) == ("not public", None), f"The system card was searched and is silent, so the result is ('not public', None). Yours is {finding(_c['claude-size'], SOURCES)}. The list `said` is not empty."
assert finding(_c["claude-size"], []) == ("not checked", None), f"With no sources nobody has looked, so 'not public' would be a false report. Yours is {finding(_c['claude-size'], [])}. Test whether `said` has anything in it."
</script>
<div data-hint>The loop knows which word it found: return <code>("documented", word)</code>.</div>
<div data-hint>An empty list is false in Python, so the second gap is just <code>said</code>.</div>
</py-cell>

### Step 3: an inference stands on documented facts

Claim 9 says that the same text costs more to send since Opus 4.7. No page we opened says so in those words. Two pages give the parts. One says that the newer [[tokenizer]] makes "approximately 30 percent more tokens" of the same text. The other gives both models the same price, $5 per million input tokens.

You may call it inferred only if **every** premise is documented. If one falls, the inference falls.

<py-cell id="s3-infer" title="Step 3 · check the premises" uses="claim_desk" needs="s1-covers,s2-finding">
<script type="text/x-python" data-part="starter">
def label(claim, sources):
    found = finding(claim, sources)
    if found[0] == "documented" or not claim["premises"]:
        return found
    proven = [finding({**claim, "topic": p}, sources) == ____ for p in claim["premises"]]
    return ("inferred", None) if ____ else found

for claim in CLAIMS[8:]:
    print(label(claim, SOURCES), "|", claim["text"], claim["premises"])

no_prices = [s for s in SOURCES if s["id"] != "models-old"]
print(label(CLAIMS[8], no_prices), "| claim 9 without the price page")

tokens = 1_000_000
print("before: $", tokens * 5 / 1_000_000, "  after: $", tokens * 130 // 100 * 5 / 1_000_000)
</script>
<script type="text/x-python" data-part="solution">
def label(claim, sources):
    found = finding(claim, sources)
    if found[0] == "documented" or not claim["premises"]:
        return found
    proven = [finding({**claim, "topic": p}, sources) == ("documented", "yes") for p in claim["premises"]]
    return ("inferred", None) if all(proven) else found

for claim in CLAIMS[8:]:
    print(label(claim, SOURCES), "|", claim["text"], claim["premises"])

no_prices = [s for s in SOURCES if s["id"] != "models-old"]
print(label(CLAIMS[8], no_prices), "| claim 9 without the price page")

tokens = 1_000_000
print("before: $", tokens * 5 / 1_000_000, "  after: $", tokens * 130 // 100 * 5 / 1_000_000)
</script>
<script type="text/x-python" data-part="check">
_c = {c["id"]: c for c in CLAIMS}
assert label(_c["tokenizer-bill"], SOURCES) == ("inferred", None), f"Both premises of claim 9 are documented, so it is inferred. Yours is {label(_c['tokenizer-bill'], SOURCES)}. A proven premise equals ('documented', 'yes')."
_half = [s for s in SOURCES if s["id"] != "models-old"]
assert label(_c["tokenizer-bill"], _half)[0] == "not checked", f"Without the price page one premise is unproven, and the claim must not stay inferred. Yours is {label(_c['tokenizer-bill'], _half)}. Use all(proven), not any(proven)."
_no = [{**s, "says": "no"} if s["id"] == "models-old" else s for s in SOURCES]
assert label(_c["tokenizer-bill"], _no)[0] != "inferred", "If a page DENIES a premise, the inference must fall. Compare with ('documented', 'yes'), not only with the word documented."
assert label(_c["fast-smaller"], SOURCES) == ("documented", "no"), "A claim without premises keeps its finding."
</script>
<div data-hint>Each premise is a small claim of its own. It is proven when its finding equals <code>("documented", "yes")</code>.</div>
<div data-hint>Every premise must hold: <code>all(proven)</code>.</div>
</py-cell>

A million tokens of old text cost $5.00. The same text is now about 1.3 million tokens and costs about $6.50. "About" matters: the page says the increase depends on the content. You can test this one for the cost of two token counts, which makes it a good inference.

<figure class="hand-note">
<svg viewBox="0 0 440 170" role="img" aria-label="Two documented facts, 30 percent more tokens and the same price per token, lead by an arrow to an inference: the same text costs about 30 percent more. If either fact goes, the inference goes.">
  <text x="12" y="34" font-size="19">+30% tokens, about</text>
  <text x="12" y="70" font-size="19">same $5 per million</text>
  <path class="ink" d="M206 28 Q232 32 240 48 M206 64 Q230 62 240 52"/>
  <path class="ink" d="M240 50 L272 50 M264 43 L274 50 L264 57"/>
  <text x="284" y="48" font-size="19">$5.00 → $6.50</text>
  <path class="ink hl" d="M282 56 Q340 62 404 55"/>
  <text x="12" y="112" font-size="17" class="soft">documented</text>
  <text x="284" y="84" font-size="17" class="soft">inferred</text>
  <text x="12" y="148" font-size="17" class="soft">take one fact away and the arrow has nothing to stand on</text>
</svg>
</figure>

### Step 4: the table

A row needs more than a label: which sources it used, and when to look again. A dated report does not change. A living page can change tonight, so it gets a recheck date 30 days after we opened it. `recheck(source)` returns that date, or `None` for a dated document.

<py-cell id="s4-table" title="Step 4 · ten rows" uses="claim_desk" needs="s1-covers,s2-finding,s3-infer">
<script type="text/x-python" data-part="starter">
from collections import Counter

def row(claim, sources):
    topics = [claim["topic"]] + claim["premises"]
    used = [s for s in sources if any(covers(s, {**claim, "topic": t}) for t in topics)]
    dates = [recheck(s) for s in used if recheck(s)]
    name, says = ____
    return {"claim": claim["text"], "label": name, "says": says,
            "sources": [s["title"] for s in used],
            "recheck": min(dates) if ____ else None}

rows = [row(c, SOURCES) for c in CLAIMS]
for r in rows:
    print(f"{r['label']:11} {r['says'] or '-':4} {r['recheck'] or 'dated':11} {r['claim']}")
print(Counter(r["label"] for r in rows))
</script>
<script type="text/x-python" data-part="solution">
from collections import Counter

def row(claim, sources):
    topics = [claim["topic"]] + claim["premises"]
    used = [s for s in sources if any(covers(s, {**claim, "topic": t}) for t in topics)]
    dates = [recheck(s) for s in used if recheck(s)]
    name, says = label(claim, sources)
    return {"claim": claim["text"], "label": name, "says": says,
            "sources": [s["title"] for s in used],
            "recheck": min(dates) if dates else None}

rows = [row(c, SOURCES) for c in CLAIMS]
for r in rows:
    print(f"{r['label']:11} {r['says'] or '-':4} {r['recheck'] or 'dated':11} {r['claim']}")
print(Counter(r["label"] for r in rows))
</script>
<script type="text/x-python" data-part="check">
_r = [row(c, SOURCES) for c in CLAIMS]
_n = Counter(x["label"] for x in _r)
assert _n["inferred"] == 2, f"Two claims are inferred. You have {_n['inferred']}. Call label(claim, sources), which checks premises. finding() does not."
assert dict(_n) == {"documented": 6, "inferred": 2, "not public": 2}, f"Expected 6 documented, 2 inferred, 2 not public. You have {dict(_n)}."
assert _r[7]["recheck"] is None, f"Claim 8 rests on a dated system card, so its recheck is None. Yours is {_r[7]['recheck']}."
assert _r[0]["recheck"] == "2027-01-25", f"Claim 1 rests on a living page opened on 2026-12-26, so it is due on 2027-01-25. Yours is {_r[0]['recheck']}. Use min(dates) when the list is not empty."
assert len(_r[8]["sources"]) == 2, "Claim 9 should name the two pages its premises come from."
</script>
<div data-hint>Step 3's function returns the pair you need: <code>label(claim, sources)</code>.</div>
<div data-hint><code>min([])</code> raises <code>ValueError</code>. Guard it with the list itself: <code>if dates</code>.</div>
</py-cell>

Six documented, two inferred, two not public. Of the six, five are documented as false.

## Break it

<break-it id="b1">

**Experiment 1: match on the topic alone.** Somebody simplifies step 1: a source counts if it is about the topic, whoever wrote it.

<predict-q id="b1-p" kind="number" answer="1">

How many of the ten labels change?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · no scope check" uses="claim_desk">
<script type="text/x-python" data-part="starter">
for claim in CLAIMS:
    # Pretend that every source is about this maker and all of its models.
    everyone = [{**s, "vendor": claim["vendor"], "models": ["*"]} for s in SOURCES]
    before, after = label(claim, SOURCES), label(claim, everyone)
    if before != after:
        print(claim["text"], "\n  ", before, "->", after)
</script>
</py-cell>

<div slot="why">

**One**, and it is a bad one. "Claude Opus 5.6 is a mixture of experts" turns from *not public* into *documented, yes*, with a working link to a real report by Google. The other nine rows still look right, so a quick review passes the table.

Claim 8 does not change, although OpenAI's report is now counted: that report declines, and the system card is silent. Both lead to "not public".

</div>
</break-it>

<break-it id="b2">

**Experiment 2: count how often it is repeated.** Six pages give the same parameter count for a closed model. We made these six up. Each entry says which page it cites.

<predict-q id="b2-p" kind="number" answer="1">

How many independent origins do the six pages have?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · follow the links" uses="claim_desk">
<script type="text/x-python" data-part="starter">
cites = {"blog A": "blog B", "blog B": "newsletter", "video": "newsletter",
         "newsletter": "forum post", "blog C": "blog A", "forum post": None}

for page in cites:
    print(f"{page:11} leads to: {origin(page, cites)}")
print(len(cites), "pages,", len({origin(p, cites) for p in cites}), "origin")
</script>
</py-cell>

<div slot="why">

**One**: an anonymous forum post. Six links are one piece of evidence, copied five times. And that one is not from the maker, so it cannot make the claim documented.

Such numbers do circulate. On 26 December 2026 one web search for Claude's design gave us several articles whose titles call Claude Mythos 5 the first "10-Trillion-Parameter" model, and one that asks how credible a "5T MoE Claim" about Opus 5 is. We read the titles, not the articles. We found neither number on any Anthropic page we opened.

</div>
</break-it>

## In real models

The table as it stands on 26 December 2026. Every claim in it can move, so it carries dates.

<right-now checked="2026-12-26">

| # | Claim | Label | What the source says |
|---|---|---|---|
| 1 | The thinking text you see is Claude's raw thinking | Documented: no | "A different model writes the summary." The text is a summary or empty, "never the raw thinking" |
| 2 | On Claude, temperature 0 always gives the same answer | Documented: no | "the results will not be fully deterministic" |
| 3 | OpenAI's prompt cache keeps your text | Documented: no | It "stores key-value (KV) tensors, not the tokens themselves" |
| 4 | Fast mode is a smaller model | Documented: no | "the same model with a faster inference configuration" |
| 5 | Anthropic trains on API traffic by default | Documented: no | "By default, we will not use your inputs or outputs from our commercial products" |
| 6 | Gemini 2.5 Pro is a mixture of experts | Documented: yes | "The Gemini 2.5 models are sparse mixture-of-experts (MoE)" |
| 7 | Claude Opus 5.6 is a mixture of experts | Not public | System card of 21 December 2026: no statement |
| 8 | Claude Opus 5.6 has trillions of parameters | Not public | Same card, and the models page: no number |
| 9 | The same text costs more to send since Opus 4.7 | Inferred | About 30% more tokens, at the same $5 per million |
| 10 | Output costs five times input because it is written one token at a time | Inferred, weakly | $4 in, $20 out, and "one token at a time". The reason is our reading |

</right-now>

Claims 3 and 5 name one vendor each. That is deliberate. Row 3 says nothing about Anthropic's cache. For row 5, OpenAI has its own page and its own exceptions. If your design depends on another vendor, open that vendor's page and add a row.

"By default" in row 5 is a condition, not decoration. The same page names the exception: data you send as feedback, or otherwise allow them to use. Copy the condition with the claim.

**What to do with this as an engineer**

1. Put the label, the quote, the link and the date next to any claim about a vendor's internals that a decision rests on.
2. Do not build on a "not public" row. If a design needs Claude's parameter count, change the design. You can measure speed, price and quality, and those are what you needed.
3. Prefer a test to an argument. Row 9 takes two calls to the token counting endpoint.
4. Give the living pages an owner and a recheck date.

## Go deeper

### Why "not public" needs work

Absence is the hardest row to fill honestly. Finding a quote takes one page. Showing that there is none takes a search, and the search has to be described: which document, which words, which day.

We downloaded the system card (276 pages) and searched its text.

| Word | Hits | What they are |
|---|---|---|
| "parameter" | 2 | Settings of an evaluation, such as effort |
| "architecture" | 2 | The design of a test harness; building architecture as a type of job |
| "trillion" | 1 | Part of a web address in a list of sites |
| "mixture" | 0 | |
| "experts" | 13 | People |

Eighteen hits, and none is about the size or the design of the model. A tool that counts hits would have reported "the card discusses parameters". Somebody has to read each hit.

The search has limits. It saw text and not pictures. It covers one document. So the honest sentence is: "Anthropic's system card of 21 December 2026 and its models page do not state it." "Anthropic has never said it" is a much larger claim, and we did not check it.

The cell below turns this into a rule: a silence counts only if the document is about the model, every word you needed was searched, and no hit was about the model.

<py-cell id="d1-silence" title="Exercise · when does a silence count?" uses="claim_desk">
<script type="text/x-python" data-part="starter">
NEEDED = ["parameter", "architecture", "mixture"]

def silence_counts(report, model):
    """True only when 'not there' is a finding and not a gap in the search."""
    if model not in report["models"]:
        return False
    if ____:                                  # some needed word was never searched
        return False
    return ____                               # no hit was about the model itself

card = {"models": ["Claude Opus 5.6", "Claude Sonnet 5.6"],
        "words": {"parameter": {"hits": 2, "about_model": 0},
                  "architecture": {"hits": 2, "about_model": 0},
                  "mixture": {"hits": 0, "about_model": 0}}}
print(silence_counts(card, "Claude Opus 5.6"))
print(silence_counts(card, "Claude Haiku 5.5"))
</script>
<script type="text/x-python" data-part="solution">
NEEDED = ["parameter", "architecture", "mixture"]

def silence_counts(report, model):
    """True only when 'not there' is a finding and not a gap in the search."""
    if model not in report["models"]:
        return False
    if any(word not in report["words"] for word in NEEDED):      # some needed word was never searched
        return False
    return all(w["about_model"] == 0 for w in report["words"].values())   # no hit was about the model itself

card = {"models": ["Claude Opus 5.6", "Claude Sonnet 5.6"],
        "words": {"parameter": {"hits": 2, "about_model": 0},
                  "architecture": {"hits": 2, "about_model": 0},
                  "mixture": {"hits": 0, "about_model": 0}}}
print(silence_counts(card, "Claude Opus 5.6"))
print(silence_counts(card, "Claude Haiku 5.5"))
</script>
<script type="text/x-python" data-part="check">
_m = "Claude Opus 5.6"
assert silence_counts(card, _m) is True, "The card was searched for all three words and no hit was about the model, so the silence counts. If you tested `hits`, look again: 2 hits about effort settings are not statements about the model."
_short = {**card, "words": {"parameter": {"hits": 0, "about_model": 0}}}
assert silence_counts(_short, _m) is False, "Only one of the three words was searched here, so the silence proves nothing. Check that every word in NEEDED is a key of report['words']."
_said = {**card, "words": {**card["words"], "architecture": {"hits": 3, "about_model": 1}}}
assert silence_counts(_said, _m) is False, "One hit IS about the model, so the document is not silent. Every about_model must be 0."
assert silence_counts(card, "Claude Haiku 5.5") is False, "The card is not about Haiku 5.5."
</script>
<div data-hint>A missing word: <code>any(word not in report["words"] for word in NEEDED)</code>.</div>
<div data-hint>The last line reads <code>about_model</code>, not <code>hits</code>, for all of <code>report["words"].values()</code>.</div>
</py-cell>

### Silent and declining are different

In the GPT-4 report OpenAI writes that, "Given both the competitive landscape and the safety implications of large-scale models like GPT-4, this report contains no further details about the architecture (including model size), hardware, training compute, dataset construction, training method, or similar." <claim-tag kind="documented"></claim-tag>

That is the best evidence a "not public" row can have: the maker tells you that it is not telling. A silent document is weaker, because you may have looked in the wrong place. Both give the same label, so note which of the two you have.

### A label has a date

"How much text was GPT-6 Astra trained on?" OpenAI's public summary of the training content is dated 2 September 2026. The form has three boxes for text: less than 1 billion tokens, 1 billion to 10 trillion, and more than 10 trillion. The third is ticked. <claim-tag kind="documented"></claim-tag> A month earlier you could not have cited it.

So the honest claim today is "more than 10 trillion tokens", a lower limit. "About 10 trillion" is not what the form says. It could be 11 or 100.

The next cell asks what a careful reader could have written on a given day. A dated document counts from its date. A living page counts from the day it was opened, because you cannot know what it said before.

<py-cell id="d2-asof" title="Exercise · the label on a given day" uses="claim_desk">
<script type="text/x-python" data-part="starter">
OPENED = "2026-12-26"

def known_since(source):
    return ____                       # its own date, or the day we opened it

def label_on(claim, sources, day):
    return label(claim, [s for s in sources if ____])

size = {"vendor": "OpenAI", "model": "GPT-6 Astra", "topic": "text-size", "premises": []}
summary = {"vendor": "OpenAI", "models": ["GPT-6 Astra"], "topics": ["text-size"], "says": "yes", "date": "2026-09-02"}

for day in ("2026-08-01", "2026-09-02", "2026-12-26"):
    print(day, label_on(size, [summary], day), label_on(CLAIMS[3], SOURCES, day))
</script>
<script type="text/x-python" data-part="solution">
OPENED = "2026-12-26"

def known_since(source):
    return source["date"] or OPENED   # its own date, or the day we opened it

def label_on(claim, sources, day):
    return label(claim, [s for s in sources if known_since(s) <= day])

size = {"vendor": "OpenAI", "model": "GPT-6 Astra", "topic": "text-size", "premises": []}
summary = {"vendor": "OpenAI", "models": ["GPT-6 Astra"], "topics": ["text-size"], "says": "yes", "date": "2026-09-02"}

for day in ("2026-08-01", "2026-09-02", "2026-12-26"):
    print(day, label_on(size, [summary], day), label_on(CLAIMS[3], SOURCES, day))
</script>
<script type="text/x-python" data-part="check">
assert known_since(summary) == "2026-09-02", f"A dated document counts from its own date. Yours is {known_since(summary)!r}."
assert known_since({"date": None}) == "2026-12-26", f"A living page has no date, so it counts from the day we opened it. Yours is {known_since({'date': None})!r}."
assert label_on(size, [summary], "2026-09-02") == ("documented", "yes"), "On the day of publication the document counts. Use <=, not <."
assert label_on(size, [summary], "2026-08-01")[0] == "not checked", "On 1 August the summary did not exist yet, so it must not be used."
assert label_on(CLAIMS[3], SOURCES, "2026-10-01")[0] == "not checked", "We opened the fast mode page on 26 December. It proves nothing about 1 October."
</script>
<div data-hint><code>source["date"] or OPENED</code> gives the date, or the opening day when the date is <code>None</code>.</div>
<div data-hint>Dates written as year-month-day sort correctly as text: <code>known_since(s) &lt;= day</code>.</div>
</py-cell>

The fast mode page gives "not checked" for every day before we opened it. That looks harsh. It is why people save a copy of a living page with the date when a contract or an audit depends on it.

### Strong and weak inferences

Rows 9 and 10 share a label and differ a lot in strength.

Row 9 is arithmetic. If both facts hold, the conclusion follows, apart from "about". And you can test it.

Row 10 is an explanation. The price ratio is documented, and so is the way of writing. Why the price is what it is, the page does not say. In general, a server can process the tokens of a prompt together, while each output token has to wait for the one before it, so output keeps the hardware busy longer per token. That fits. So would a business decision. All four of the latest models on that page have the same ratio of 5: $8 and $40, $4 and $20, $2 and $10, $0.10 and $0.50. A ratio that never varies may just as well be a pricing policy.

Two questions sort them. **What else would explain the same facts?** And **what result would prove me wrong?** If the first has a good answer and the second has none, write "inferred, weakly", or drop the row.

A popular bad inference: "Fable 5.2 costs twice as much as Opus 5.6, so it is twice as large." The prices are documented. The step from price to size is not, and nothing you can measure would refute it.

### When a source is wrong or misses the case

"Documented" means that the maker said it. It does not mean that the statement is true in every case. In September 2025 Anthropic wrote about three bugs that had made Claude's answers worse. The post says "We never reduce model quality due to demand, time of day, or server load." The same post reports that at the worst hour 16% of Sonnet 4 requests were affected by a routing error. <claim-tag kind="documented"></claim-tag> Both sentences can be true: one is about intent, the other about a fault. If you had read only the first, a drop in quality would have looked impossible.

So keep your own measurements. A documented promise is a reason to expect something, and your evals are how you notice when it does not hold.

### Common bugs in evidence tables

| Symptom | Cause | Fix |
|---|---|---|
| A row cites a real report and is still wrong | The report is about another model | Compare maker and model before you read the sentence |
| "Not public" rows that a colleague refutes in a minute | Nobody had searched. It was "not checked" | Record the document, the words and the day |
| The quote is not on the page any more | A living page changed | Keep the quote and the opening date, and recheck every 30 days |
| "They don't train on our data", and then somebody presses thumbs up | The condition was dropped | Copy "by default" and the exception into the row |
| A range became a number | "More than 10 trillion" was shortened | Quote the box, not its edge |
| Many links, no maker among them | All pages copy one origin | Follow each link to the page that cites nobody |

### Trade-offs

- **Strict or useful.** With only documented rows you lose row 9, which a finance team needs. With loose inference the table fills with opinions. Keep inferences, name their premises, and say how to test them.
- **How often to recheck.** Eight of our twelve sources are living pages. A monthly check of eight pages is cheap. Three hundred claims need an owner for each, or a rule that unowned rows are deleted.
- **A table or a sentence.** For a small decision, one sentence with a link and a date does the same job.

### Where this fits in the module

The other lessons of this module make claims about closed products all the time. [One prompt, end to end](#/l/13-inside-claude-codex/one-prompt-end-to-end) and [How the context is assembled](#/l/13-inside-claude-codex/how-context-is-assembled) can read Codex's source, because it is an open repository. Claude Code's behaviour comes from its documentation and from what you can observe. That is the same split: read it, or infer it. The models behind both products stay closed.

### Harder exercises

1. Add row 11: "OpenAI trains on API traffic by default." Open OpenAI's page on your data. Write the record with vendor, models, topic, `says`, date and quote. Which exception does it name?
2. Change `finding` so that a newer dated statement beats an older one, and only statements of the same date can conflict. What should a living page count as?
3. Give `label` a third element, `strength`, for inferred rows: `"tested"`, `"testable"` or `"untestable"`. Which of rows 9 and 10 gets which?
4. Take a design document of your own team. Pull out every sentence about a vendor's internals and label each. How many would you have to delete?

### Interview questions

**A design document says "GPT-6 has about 2 trillion parameters, so latency will be X". How do you respond?**
I ask for the source of the number. I know of no published count, so I would mark it not public until somebody shows a statement by OpenAI about that model. Then I would remove the dependency: we need latency, and latency can be measured at the API with our own prompts.

**What is the difference between "not public" and "we don't know"?**
"Not public" is a finding: these documents, about this model, were searched on this day, and the fact is not stated. "We don't know" may only mean that nobody looked. The first can go into a table, the second is a task.

**When is it fine to rely on an inference about a closed model?**
When every premise is documented for that model, no other explanation is as good, and we can test it or survive being wrong. The bill going up by about 30% with a new tokenizer passes: two token counts settle it.

**A vendor's page says your data is not used for training by default. What do you still check?**
Which products and plans the sentence covers, the exceptions such as feedback, how long logs are kept, and the date of the page. Then I store the quote with the date, because the page can change.

**The model itself says it is a mixture of experts. Is that evidence?**
No. It is generated text and may repeat a rumour from the training data. Only a statement by the maker documents it.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What must be true before you may write "not public" in the table, and what do you write if it is not?

<div slot="answer">

You searched a document that is about this maker and this model, for the words that matter, and no hit was a statement about the model. Or the maker says that it will not tell. Otherwise it is "not checked", which is a to-do and does not belong in the table.

</div>
</recall-q>
<recall-q id="r2">

A row says "Claude is a mixture of experts" and links to a real report by Google. Which check failed?

<div slot="answer">

Scope. The source must match the maker, the model and the topic. Google's report is about the Gemini 2.5 models, so it says nothing about Claude. For Claude Opus 5.6 the label is "not public".

</div>
</recall-q>
<recall-q id="r3">

What makes a claim "inferred", and what happens when one of its premises falls?

<div slot="answer">

The maker does not state it, and every fact it rests on is documented for that model. If one premise falls, the inference falls with it. Example: about 30% more tokens and the same $5 per million give about $6.50 for text that cost $5.00.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="anthropic-opus-5-6-system-card,openai-gpt-4-technical-report,google-gemini-2-5-report,openai-gpt-6-astra-training-summary,anthropic-token-counting,anthropic-thinking-overview,openai-prompt-caching,anthropic-three-issues-postmortem"></res-list>
